// Constantes físicas
const PHYSICS = {
  COULOMB_CONSTANT: 8.9875517923e9, // N⋅m²/C²
  EPSILON_0: 8.8541878128e-12, // F/m (permitividad del vacío)
  EPSILON_PIXELS: 5, // píxeles mínimos para evitar singularidades
  DEFAULT_SCALE: 0.01, // metros por píxel (1px = 1cm)
};

// Configuración de renderizado
const RENDER_CONFIG = {
  GRID_SIZE: 44,
  VECTOR_MAX_LENGTH: 22,
  VECTOR_HEAD_SIZE: 6,
  FORCE_ARROW_SCALE: 40,
  FORCE_ARROW_MAX_LENGTH: 60,
  SIDE_OFFSET: 9,
  FIELD_LINE_STEP: 2,
  FIELD_LINE_MAX_LENGTH: 600,
  FIELD_LINE_DENSITY: 8,
};

// Estado de la aplicación
const state = {
  // Modo de simulación actual
  simulationMode: 'point-charges', // 'point-charges', 'continuous-distributions', o 'mixed'
  
  charges: [
    { id: 1, q: +1, x: 220, y: 220, color: '#22d3ee', radius: 12 },
    { id: 2, q: -2, x: 520, y: 300, color: '#fb7185', radius: 12 },
  ],
  
  // Distribuciones continuas
  distributions: [],
  
  // Configuración de visualización
  visualization: {
    showVectors: true,
    showLabels: true,
    showPairForces: true,
    showNetForces: false,
    showProbe: true,
    showFieldLines: true,
    
    // Nuevas opciones para modo mixto
    showContributions: true,
    showResultant: true,
  },
  
  // Configuración física
  physics: {
    scale: PHYSICS.DEFAULT_SCALE,
  },
  
  // Estado de interacción
  interaction: {
    mouse: { x: 0, y: 0 },
    mouseInsideCanvas: false,
    dragging: null,
    dragType: null, // 'charge' o 'distribution'
    dragOffset: { x: 0, y: 0 },
    activeTouchId: null,
  },
  
  // Configuración del canvas
  canvas: {
    width: 900,
    height: 540,
    background: '#0a0f1e',
  },
  
  // Estado de ejercicios interactivos
  exercise: {
    currentExercise: null,
    currentQuestionIndex: 0,
    questions: [],
    score: 0,
    hintsUsed: 0,
    isActive: false,
    userAnswers: [],
    targetPoint: null, // Para ejercicios de click
  }
};


// Clase para manejar cargas eléctricas
class Charge {
  constructor(id, q, x, y, color = null) {
    this.id = id;
    this.q = q; // magnitud de la carga
    this.x = x; // posición x
    this.y = y; // posición y
    this.color = color || (q > 0 ? '#fbbf24' : '#fb7185');
    this.radius = 12;
  }
  
  // Verificar si un punto está dentro de esta carga
  containsPoint(x, y) {
    return Math.hypot(x - this.x, y - this.y) <= this.radius + 2;
  }
  
  // Mover la carga a una nueva posición
  moveTo(x, y, canvasWidth, canvasHeight) {
    this.x = Math.max(this.radius + 5, Math.min(canvasWidth - this.radius - 5, x));
    this.y = Math.max(this.radius + 5, Math.min(canvasHeight - this.radius - 5, y));
  }
  
  // Obtener información de la carga
  getInfo() {
    return {
      id: this.id,
      charge: this.q,
      position: { x: Math.round(this.x), y: Math.round(this.y) }
    };
  }
}

// Clase base para distribuciones continuas de carga
class ContinuousDistribution {
  constructor(id, type, chargeDensity, parameters, position = { x: 0, y: 0 }) {
    this.id = id;
    this.type = type; // 'line-infinite', 'line-finite', 'ring', 'disk', 'sphere', 'cylinder'
    this.chargeDensity = chargeDensity; // C/m, C/m², o C/m³
    this.parameters = parameters; // Parámetros específicos de la geometría
    this.position = position; // Posición del centro en píxeles
    this.color = this.getDefaultColor();
    this.visible = true;
  }
  
  getDefaultColor() {
    return this.chargeDensity > 0 ? '#fbbf24' : '#f59e0b';
  }
  
  // Método abstracto - debe ser implementado por cada tipo específico
  electricFieldAt(x, y, scale) {
    throw new Error('electricFieldAt debe ser implementado por la subclase');
  }
  
  // Obtener información de la distribución
  getInfo() {
    return {
      id: this.id,
      type: this.type,
      density: this.chargeDensity,
      parameters: this.parameters,
      position: this.position
    };
  }
  
  // Verificar si un punto está dentro de la distribución (para interacción)
  containsPoint(x, y) {
    const dx = x - this.position.x;
    const dy = y - this.position.y;
    return Math.hypot(dx, dy) <= 20; // Radio básico para interacción
  }
  
  // Mover la distribución
  moveTo(x, y, canvasWidth, canvasHeight) {
    this.position.x = Math.max(20, Math.min(canvasWidth - 20, x));
    this.position.y = Math.max(20, Math.min(canvasHeight - 20, y));
  }
}

// Línea infinita cargada
class InfiniteLine extends ContinuousDistribution {
  constructor(id, chargeDensity, position, orientation = 'vertical') {
    super(id, 'line-infinite', chargeDensity, { orientation }, position);
  }
  
  electricFieldAt(x, y, scale) {
    const dx = (x - this.position.x) * scale; // metros
    const dy = (y - this.position.y) * scale; // metros
    
    if (this.parameters.orientation === 'vertical') {
      // Línea vertical - campo solo en dirección x (perpendicular a la línea)
      if (Math.abs(dx) < 1e-10) return { Ex: 0, Ey: 0, magnitude: 0 };
      
      const r_perp = Math.abs(dx); // distancia perpendicular a la línea
      const E_magnitude = (2 * PHYSICS.COULOMB_CONSTANT * Math.abs(this.chargeDensity)) / r_perp;
      const Ex = Math.sign(this.chargeDensity) * Math.sign(dx) * E_magnitude;
      
      return { Ex, Ey: 0, magnitude: E_magnitude };
    } else {
      // Línea horizontal - campo solo en dirección y (perpendicular a la línea)
      if (Math.abs(dy) < 1e-10) return { Ex: 0, Ey: 0, magnitude: 0 };
      
      const r_perp = Math.abs(dy); // distancia perpendicular a la línea
      const E_magnitude = (2 * PHYSICS.COULOMB_CONSTANT * Math.abs(this.chargeDensity)) / r_perp;
      const Ey = Math.sign(this.chargeDensity) * Math.sign(dy) * E_magnitude;
      
      return { Ex: 0, Ey, magnitude: E_magnitude };
    }
  }
}

// Línea finita cargada
class FiniteLine extends ContinuousDistribution {
  constructor(id, chargeDensity, position, length, orientation = 'horizontal') {
    super(id, 'line-finite', chargeDensity, { length, orientation }, position);
  }
  
  electricFieldAt(x, y, scale) {
    const dx_px = x - this.position.x;
    const dy_px = y - this.position.y;
    const dx = dx_px * scale; // metros
    const dy = dy_px * scale; // metros
    
    let Ex = 0, Ey = 0;
    
    if (this.parameters.orientation === 'horizontal') {
      // Línea horizontal de longitud L centrada en el origen local
      const L = this.parameters.length;
      const a = L / 2;
      
      if (Math.abs(dy) < 1e-12) {
        // Punto sobre la línea
        if (Math.abs(dx) <= a) return { Ex: 0, Ey: 0, magnitude: 0 };
        
        const sign = Math.sign(dx);
        Ex = (PHYSICS.COULOMB_CONSTANT * this.chargeDensity * sign) / (dx * dx);
      } else {
        // Integración para línea finita
        const r1 = Math.sqrt((dx - a) * (dx - a) + dy * dy);
        const r2 = Math.sqrt((dx + a) * (dx + a) + dy * dy);
        
        const factor = PHYSICS.COULOMB_CONSTANT * this.chargeDensity;
        Ex = factor * ((dx - a) / r1 - (dx + a) / r2) / dy;
        Ey = factor * (1 / r2 - 1 / r1) / dy;
      }
    } else {
      // Línea vertical de longitud L centrada en el origen local
      const L = this.parameters.length;
      const a = L / 2;
      
      if (Math.abs(dx) < 1e-12) {
        // Punto sobre la línea
        if (Math.abs(dy) <= a) return { Ex: 0, Ey: 0, magnitude: 0 };
        
        const sign = Math.sign(dy);
        Ey = (PHYSICS.COULOMB_CONSTANT * this.chargeDensity * sign) / (dy * dy);
      } else {
        // Integración para línea finita
        const r1 = Math.sqrt(dx * dx + (dy - a) * (dy - a));
        const r2 = Math.sqrt(dx * dx + (dy + a) * (dy + a));
        
        const factor = PHYSICS.COULOMB_CONSTANT * this.chargeDensity;
        Ex = factor * (1 / r2 - 1 / r1) / dx;
        Ey = factor * ((dy - a) / r1 - (dy + a) / r2) / dx;
      }
    }
    
    return { Ex, Ey, magnitude: Math.hypot(Ex, Ey) };
  }
}

// Anillo cargado
class ChargedRing extends ContinuousDistribution {
  constructor(id, chargeDensity, position, radius) {
    super(id, 'ring', chargeDensity, { radius }, position);
  }
  
  electricFieldAt(x, y, scale) {
    const dx = (x - this.position.x) * scale; // metros
    const dy = (y - this.position.y) * scale; // metros
    const R = this.parameters.radius; // metros
    
    const r = Math.sqrt(dx * dx + dy * dy);
    
    if (r < 1e-12) {
      // En el centro del anillo, el campo es cero por simetría
      return { Ex: 0, Ey: 0, magnitude: 0 };
    }
    
    // Para un anillo cargado en 2D, usamos la aproximación de campo radial
    const Q_total = 2 * Math.PI * R * this.chargeDensity;
    
    // Campo eléctrico para anillo en el plano (aproximación 2D)
    let E_magnitude;
    if (Math.abs(r - R) < 0.1 * R) {
      // Cerca del anillo, campo muy alto
      E_magnitude = PHYSICS.COULOMB_CONSTANT * Math.abs(Q_total) / (R * R * 0.1);
    } else {
      // Lejos del anillo, como carga puntual
      E_magnitude = PHYSICS.COULOMB_CONSTANT * Math.abs(Q_total) / (r * r);
    }
    
    const direction = Math.sign(this.chargeDensity);
    const Ex = direction * E_magnitude * dx / r;
    const Ey = direction * E_magnitude * dy / r;
    
    return { Ex, Ey, magnitude: E_magnitude };
  }
}

// Disco cargado
class ChargedDisk extends ContinuousDistribution {
  constructor(id, chargeDensity, position, radius) {
    super(id, 'disk', chargeDensity, { radius }, position);
  }
  
  electricFieldAt(x, y, scale) {
    const dx = (x - this.position.x) * scale; // metros
    const dy = (y - this.position.y) * scale; // metros
    const R = this.parameters.radius; // metros
    
    const r = Math.sqrt(dx * dx + dy * dy);
    
    if (r < 1e-12) {
      // En el centro del disco, campo es cero por simetría en el plano
      return { Ex: 0, Ey: 0, magnitude: 0 };
    }
    
    // Para un disco en 2D, aproximamos como integración de anillos concéntricos
    const Q_total = Math.PI * R * R * this.chargeDensity;
    
    if (r >= R) {
      // Fuera del disco - como carga puntual
      const E_magnitude = PHYSICS.COULOMB_CONSTANT * Math.abs(Q_total) / (r * r);
      const direction = Math.sign(this.chargeDensity);
      
      const Ex = direction * E_magnitude * dx / r;
      const Ey = direction * E_magnitude * dy / r;
      
      return { Ex, Ey, magnitude: E_magnitude };
    } else {
      // Dentro del disco - campo lineal con la distancia (aproximación)
      const charge_enclosed = Math.PI * r * r * this.chargeDensity;
      const E_magnitude = PHYSICS.COULOMB_CONSTANT * Math.abs(charge_enclosed) / (r * r);
      const direction = Math.sign(this.chargeDensity);
      
      const Ex = direction * E_magnitude * dx / r;
      const Ey = direction * E_magnitude * dy / r;
      
      return { Ex, Ey, magnitude: E_magnitude };
    }
  }
}

// Esfera cargada uniformemente
class ChargedSphere extends ContinuousDistribution {
  constructor(id, chargeDensity, position, radius) {
    super(id, 'sphere', chargeDensity, { radius }, position);
  }
  
  electricFieldAt(x, y, scale) {
    const dx = (x - this.position.x) * scale; // metros
    const dy = (y - this.position.y) * scale; // metros
    const R = this.parameters.radius; // metros
    
    const r = Math.sqrt(dx * dx + dy * dy);
    
    if (r < 1e-12) return { Ex: 0, Ey: 0, magnitude: 0 };
    
    const Q_total = (4/3) * Math.PI * R * R * R * this.chargeDensity;
    
    if (r >= R) {
      // Fuera de la esfera - como carga puntual
      const E_magnitude = PHYSICS.COULOMB_CONSTANT * Math.abs(Q_total) / (r * r);
      const direction = Math.sign(this.chargeDensity);
      
      const Ex = direction * E_magnitude * dx / r;
      const Ey = direction * E_magnitude * dy / r;
      
      return { Ex, Ey, magnitude: E_magnitude };
    } else {
      // Dentro de la esfera - campo lineal con la distancia
      const E_magnitude = PHYSICS.COULOMB_CONSTANT * Q_total * r / (R * R * R);
      const direction = Math.sign(this.chargeDensity);
      
      const Ex = direction * E_magnitude * dx / r;
      const Ey = direction * E_magnitude * dy / r;
      
      return { Ex, Ey, magnitude: Math.abs(E_magnitude) };
    }
  }
}

// Cilindro infinito cargado
class InfiniteCylinder extends ContinuousDistribution {
  constructor(id, chargeDensity, position, radius) {
    super(id, 'cylinder', chargeDensity, { radius }, position);
  }
  
  electricFieldAt(x, y, scale) {
    const dx = (x - this.position.x) * scale; // metros
    const dy = (y - this.position.y) * scale; // metros
    const R = this.parameters.radius; // metros
    
    const r = Math.sqrt(dx * dx + dy * dy);
    
    if (r < 1e-12) return { Ex: 0, Ey: 0, magnitude: 0 };
    
    let E_magnitude;
    
    if (r >= R) {
      // Fuera del cilindro
      const lambda = 2 * Math.PI * R * this.chargeDensity; // carga lineal equivalente
      E_magnitude = (2 * PHYSICS.COULOMB_CONSTANT * Math.abs(lambda)) / r;
    } else {
      // Dentro del cilindro - campo lineal
      const lambda = 2 * Math.PI * R * this.chargeDensity;
      E_magnitude = (2 * PHYSICS.COULOMB_CONSTANT * Math.abs(lambda) * r) / (R * R);
    }
    
    const direction = Math.sign(this.chargeDensity);
    const Ex = direction * E_magnitude * dx / r;
    const Ey = direction * E_magnitude * dy / r;
    
    return { Ex, Ey, magnitude: E_magnitude };
  }
}

// Placas paralelas cargadas
class ParallelPlates extends ContinuousDistribution {
  constructor(id, chargeDensity, position, width, separation) {
    super(id, 'parallel-plates', chargeDensity, { width, separation }, position);
  }
  
  electricFieldAt(x, y, scale) {
    const dx = (x - this.position.x) * scale; // metros
    const dy = (y - this.position.y) * scale; // metros
    const width = this.parameters.width; // metros
    const separation = this.parameters.separation; // metros
    
    // Las placas están orientadas verticalmente, separadas horizontalmente
    // Placa izquierda en x = -separation/2, placa derecha en x = +separation/2
    const leftPlateX = -separation / 2;
    const rightPlateX = separation / 2;
    
    // Verificar si el punto está dentro del ancho de las placas
    const halfWidth = width / 2;
    const withinPlateHeight = Math.abs(dy) <= halfWidth;
    
    let Ex = 0, Ey = 0;
    
    if (withinPlateHeight) {
      // Entre las placas y a la altura correcta
      if (dx >= leftPlateX && dx <= rightPlateX) {
        // Campo uniforme entre las placas
        const E_magnitude = Math.abs(this.chargeDensity) / PHYSICS.EPSILON_0;
        const direction = Math.sign(this.chargeDensity);
        Ex = direction * E_magnitude; // Campo horizontal uniforme
        Ey = 0;
      } else {
        // Fuera de las placas horizontalmente - campo débil con efecto de borde
        const distanceFromCenter = Math.abs(dx) - separation / 2;
        const edgeEffect = Math.exp(-distanceFromCenter / (separation / 4));
        const E_magnitude = Math.abs(this.chargeDensity) / (2 * PHYSICS.EPSILON_0) * edgeEffect;
        const direction = dx < leftPlateX ? -Math.sign(this.chargeDensity) : Math.sign(this.chargeDensity);
        Ex = direction * E_magnitude;
        Ey = 0;
      }
    } else {
      // Fuera del ancho de las placas - campo más débil con componente vertical
      const distanceFromCenter = Math.sqrt(dx * dx + (Math.abs(dy) - halfWidth) * (Math.abs(dy) - halfWidth));
      
      if (distanceFromCenter > 0) {
        // Campo que disminuye con la distancia
        const falloffFactor = Math.exp(-distanceFromCenter / width);
        const E_magnitude = Math.abs(this.chargeDensity) / (4 * PHYSICS.EPSILON_0) * falloffFactor;
        
        if (dx >= leftPlateX && dx <= rightPlateX) {
          // Directamente arriba o abajo de las placas
          const direction = Math.sign(this.chargeDensity);
          Ex = direction * E_magnitude * 0.5; // Componente horizontal débil
          Ey = direction * E_magnitude * Math.sign(dy) * 0.8; // Componente vertical hacia afuera
        } else {
          // En las esquinas - campo diagonal
          const direction = Math.sign(this.chargeDensity);
          const cos_theta = Math.abs(dx) / distanceFromCenter;
          const sin_theta = Math.abs(dy - halfWidth * Math.sign(dy)) / distanceFromCenter;
          
          Ex = direction * E_magnitude * cos_theta * Math.sign(dx);
          Ey = direction * E_magnitude * sin_theta * Math.sign(dy);
        }
      }
    }
    
    const magnitude = Math.sqrt(Ex * Ex + Ey * Ey);
    return { Ex, Ey, magnitude };
  }
  
  containsPoint(x, y) {
    const dx = x - this.position.x;
    const dy = y - this.position.y;
    const width = this.parameters.width * (1 / state.physics.scale); // convertir a píxeles
    const separation = this.parameters.separation * (1 / state.physics.scale);
    
    // Verificar si está cerca de alguna de las placas
    const leftPlateX = -separation / 2;
    const rightPlateX = separation / 2;
    const halfWidth = width / 2;
    
    const nearLeftPlate = Math.abs(dx - leftPlateX) <= 15 && Math.abs(dy) <= halfWidth + 10;
    const nearRightPlate = Math.abs(dx - rightPlateX) <= 15 && Math.abs(dy) <= halfWidth + 10;
    
    return nearLeftPlate || nearRightPlate;
  }
}

// Clase para cálculos de física
class PhysicsEngine {
  static toMeters(pixelDistance, scale) {
    return pixelDistance * scale;
  }
  
  static electricFieldAt(x, y, charges, scale, distributions = []) {
    let Ex = 0, Ey = 0;
    const eps2 = (PHYSICS.EPSILON_PIXELS * scale) ** 2;
    
    // Contribución de cargas puntuales
    for (const charge of charges) {
      const dx_px = x - charge.x;
      const dy_px = y - charge.y;
      const dx_m = this.toMeters(dx_px, scale);
      const dy_m = this.toMeters(dy_px, scale);
      
      const r2 = Math.max(dx_m * dx_m + dy_m * dy_m, eps2);
      const invR = 1 / Math.sqrt(r2);
      const invR3 = invR * invR * invR;
      const coef = PHYSICS.COULOMB_CONSTANT * charge.q * invR3;
      
      Ex += coef * dx_m;
      Ey += coef * dy_m;
    }
    
    // Contribución de distribuciones continuas
    for (const distribution of distributions) {
      if (distribution.visible) {
        const field = distribution.electricFieldAt(x, y, scale);
        Ex += field.Ex;
        Ey += field.Ey;
      }
    }
    
    return { Ex, Ey, magnitude: Math.hypot(Ex, Ey) };
  }
  
  static forceOnChargeByCharge(chargeA, chargeB, scale) {
    const dx_px = chargeA.x - chargeB.x;
    const dy_px = chargeA.y - chargeB.y;
    const dx_m = this.toMeters(dx_px, scale);
    const dy_m = this.toMeters(dy_px, scale);
    
    const r2 = Math.max(dx_m * dx_m + dy_m * dy_m, (PHYSICS.EPSILON_PIXELS * scale) ** 2);
    const r = Math.sqrt(r2);
    
    const Fmag = PHYSICS.COULOMB_CONSTANT * Math.abs(chargeA.q * chargeB.q) / r2;
    const isRepulsive = Math.sign(chargeA.q * chargeB.q) > 0;
    const direction = isRepulsive ? 1 : -1; // repulsión: aleja, atracción: acerca
    
    const ux = dx_m / r;
    const uy = dy_m / r;
    
    return {
      Fx: direction * Fmag * ux,
      Fy: direction * Fmag * uy,
      magnitude: Fmag,
      angle: Math.atan2(direction * Fmag * uy, direction * Fmag * ux)
    };
  }
  
  static netForceOnCharge(targetIndex, charges, scale) {
    let Fx = 0, Fy = 0;
    const targetCharge = charges[targetIndex];
    
    for (let i = 0; i < charges.length; i++) {
      if (i === targetIndex) continue;
      
      const force = this.forceOnChargeByCharge(targetCharge, charges[i], scale);
      Fx += force.Fx;
      Fy += force.Fy;
    }
    
    return {
      Fx,
      Fy,
      magnitude: Math.hypot(Fx, Fy),
      angle: Math.atan2(Fy, Fx)
    };
  }
}

// Clase para manejo de ejercicios interactivos
class ExerciseManager {
  constructor() {
    this.exercises = this.initializeExercises();
  }
  
  initializeExercises() {
    return {
      'basic-field': {
        title: 'Campo Eléctrico Básico',
        description: 'Aprende los conceptos fundamentales del campo eléctrico.',
        questions: [
          {
            type: 'multiple-choice',
            question: '¿Cuál es la unidad del campo eléctrico en el Sistema Internacional?',
            options: {
              a: 'Newton por metro (N/m)',
              b: 'Newton por coulomb (N/C)',
              c: 'Coulomb por metro (C/m)',
              d: 'Voltio por metro (V/m)'
            },
            correct: 'b',
            explanation: 'El campo eléctrico se mide en Newton por Coulomb (N/C), que también es equivalente a Voltio por metro (V/m).',
            hint: 'Recuerda que el campo eléctrico es la fuerza por unidad de carga.',
            setup: () => {
              // Configuración específica para esta pregunta
              state.charges = [new Charge(1, 2, 300, 200, '#22d3ee')];
              state.simulationMode = 'point-charges';
            }
          },
          {
            type: 'click',
            question: 'Haz clic en el punto donde el campo eléctrico es más intenso.',
            targetPoint: { x: 300, y: 200 },
            tolerance: 30,
            explanation: 'El campo eléctrico es más intenso cerca de las cargas. La intensidad disminuye con el cuadrado de la distancia.',
            hint: 'El campo eléctrico es más fuerte cerca de las cargas eléctricas.',
            setup: () => {
              state.charges = [
                new Charge(1, 3, 300, 200, '#22d3ee'),
                new Charge(2, -1, 500, 300, '#fb7185')
              ];
              state.visualization.showVectors = true;
              state.visualization.showFieldLines = true;
            }
          },
          {
            type: 'numeric',
            question: 'Una carga de +2 μC está ubicada en el origen. ¿Cuál es la magnitud del campo eléctrico a 0.1 m de distancia? (En N/C)',
            correct: 1.8e6,
            tolerance: 0.1e6,
            unit: 'N/C',
            explanation: 'Usando E = k*q/r², donde k = 8.99×10⁹ N⋅m²/C², q = 2×10⁻⁶ C, r = 0.1 m. E = (8.99×10⁹)(2×10⁻⁶)/(0.1)² = 1.8×10⁶ N/C',
            hint: 'Usa la fórmula E = k*q/r². Recuerda convertir μC a C.',
            setup: () => {
              state.charges = [new Charge(1, 2, 450, 270, '#22d3ee')];
              state.physics.scale = 0.001; // 1px = 1mm para mejor visualización
            }
          }
        ]
      },
      
      'superposition': {
        title: 'Principio de Superposición',
        description: 'Comprende cómo se combinan los campos eléctricos de múltiples cargas.',
        questions: [
          {
            type: 'multiple-choice',
            question: '¿Qué establece el principio de superposición para campos eléctricos?',
            options: {
              a: 'Los campos se cancelan mutuamente',
              b: 'El campo total es la suma vectorial de los campos individuales',
              c: 'Solo importa la carga más grande',
              d: 'Los campos se multiplican entre sí'
            },
            correct: 'b',
            explanation: 'El principio de superposición establece que el campo eléctrico total es la suma vectorial de todos los campos individuales.',
            hint: 'Piensa en cómo se combinan las fuerzas vectoriales.',
            setup: () => {
              state.charges = [
                new Charge(1, 1, 250, 270, '#22d3ee'),
                new Charge(2, 1, 450, 270, '#22d3ee'),
                new Charge(3, -2, 350, 200, '#fb7185')
              ];
              state.visualization.showVectors = true;
            }
          },
          {
            type: 'click',
            question: 'Haz clic en el punto donde el campo eléctrico neto es aproximadamente cero.',
            targetPoint: { x: 350, y: 270 },
            tolerance: 25,
            explanation: 'En el punto medio entre dos cargas iguales del mismo signo, los campos eléctricos apuntan en direcciones opuestas y se cancelan completamente, resultando en campo neto cero.',
            hint: 'Busca el punto equidistante entre las dos cargas positivas donde los vectores de campo tienen la misma magnitud pero direcciones opuestas.',
            setup: () => {
              state.charges = [
                new Charge(1, 2, 300, 270, '#22d3ee'),
                new Charge(2, 2, 400, 270, '#22d3ee')
              ];
              state.visualization.showVectors = true;
              state.visualization.showFieldLines = true;
            }
          },
          {
            type: 'numeric',
            question: 'Dos cargas de +3 μC están separadas 0.2 m. ¿Cuál es la magnitud del campo eléctrico en el punto medio? (En N/C)',
            correct: 0,
            tolerance: 1000,
            unit: 'N/C',
            explanation: 'En el punto medio entre dos cargas iguales, los campos eléctricos se cancelan completamente, resultando en campo neto cero.',
            hint: 'Considera la dirección de los campos eléctricos de cada carga.',
            setup: () => {
              state.charges = [
                new Charge(1, 3, 350, 270, '#22d3ee'),
                new Charge(2, 3, 550, 270, '#22d3ee')
              ];
              state.physics.scale = 0.001;
            }
          }
        ]
      },
      
      'field-lines': {
        title: 'Líneas de Campo Eléctrico',
        description: 'Aprende a interpretar y dibujar líneas de campo eléctrico.',
        questions: [
          {
            type: 'multiple-choice',
            question: '¿En qué dirección apuntan las líneas de campo eléctrico?',
            options: {
              a: 'Desde cargas negativas hacia cargas positivas',
              b: 'Desde cargas positivas hacia cargas negativas',
              c: 'Perpendiculares a las cargas',
              d: 'En direcciones aleatorias'
            },
            correct: 'b',
            explanation: 'Las líneas de campo eléctrico siempre van desde cargas positivas hacia cargas negativas.',
            hint: 'Piensa en la dirección de la fuerza que experimentaría una carga de prueba positiva.',
            setup: () => {
              state.charges = [
                new Charge(1, 2, 300, 200, '#22d3ee'),
                new Charge(2, -1, 500, 300, '#fb7185')
              ];
              state.visualization.showFieldLines = true;
              state.visualization.showVectors = false;
            }
          },
          {
            type: 'multiple-choice',
            question: '¿Qué indican las líneas de campo más densas (más juntas)?',
            options: {
              a: 'Campo eléctrico más débil',
              b: 'Campo eléctrico más fuerte',
              c: 'Ausencia de campo',
              d: 'Campo eléctrico constante'
            },
            correct: 'b',
            explanation: 'La densidad de las líneas de campo es proporcional a la intensidad del campo eléctrico.',
            hint: 'Observa las líneas cerca y lejos de las cargas.',
            setup: () => {
              state.charges = [new Charge(1, 3, 400, 270, '#22d3ee')];
              state.visualization.showFieldLines = true;
            }
          },
          {
            type: 'click',
            question: 'Haz clic en una región donde las líneas de campo están más densas.',
            targetPoint: { x: 400, y: 270 },
            tolerance: 50,
            explanation: 'Las líneas de campo están más densas cerca de las cargas, indicando un campo más intenso.',
            hint: 'Las líneas están más juntas cerca de las cargas.',
            setup: () => {
              state.charges = [new Charge(1, 2, 400, 270, '#22d3ee')];
              state.visualization.showFieldLines = true;
              state.visualization.showVectors = false;
            }
          }
        ]
      },
      
      'potential': {
        title: 'Potencial Eléctrico',
        description: 'Explora la relación entre campo eléctrico y potencial.',
        questions: [
          {
            type: 'multiple-choice',
            question: '¿Cuál es la relación entre campo eléctrico y potencial eléctrico?',
            options: {
              a: 'E = V',
              b: 'E = -∇V (gradiente negativo del potencial)',
              c: 'E = V²',
              d: 'No hay relación'
            },
            correct: 'b',
            explanation: 'El campo eléctrico es el gradiente negativo del potencial eléctrico.',
            hint: 'El campo apunta en la dirección de mayor disminución del potencial.',
            setup: () => {
              state.charges = [new Charge(1, 1, 400, 270, '#22d3ee')];
            }
          },
          {
            type: 'multiple-choice',
            question: '¿Dónde es mayor el potencial eléctrico cerca de una carga positiva?',
            options: {
              a: 'Lejos de la carga',
              b: 'Cerca de la carga',
              c: 'Es constante en todos lados',
              d: 'No se puede determinar'
            },
            correct: 'b',
            explanation: 'El potencial eléctrico debido a una carga positiva es mayor cerca de la carga y disminuye con la distancia.',
            hint: 'Recuerda que V = k*q/r para una carga puntual.',
            setup: () => {
              state.charges = [new Charge(1, 2, 400, 270, '#22d3ee')];
            }
          },
          {
            type: 'numeric',
            question: 'Una carga de +1 μC está en el origen. ¿Cuál es el potencial eléctrico a 0.1 m de distancia? (En V)',
            correct: 89950,
            tolerance: 1000,
            unit: 'V',
            explanation: 'V = k*q/r = (8.99×10⁹)(1×10⁻⁶)/(0.1) = 89,950 V',
            hint: 'Usa la fórmula V = k*q/r.',
            setup: () => {
              state.charges = [new Charge(1, 1, 450, 270, '#22d3ee')];
            }
          }
        ]
      },
      
      'force-analysis': {
        title: 'Análisis de Fuerzas',
        description: 'Analiza las fuerzas eléctricas entre cargas.',
        questions: [
          {
            type: 'multiple-choice',
            question: '¿Qué establece la ley de Coulomb?',
            options: {
              a: 'F = k*q₁*q₂/r',
              b: 'F = k*q₁*q₂/r²',
              c: 'F = k*q₁*q₂*r²',
              d: 'F = q₁*q₂/k*r²'
            },
            correct: 'b',
            explanation: 'La ley de Coulomb establece que F = k*q₁*q₂/r², donde la fuerza es inversamente proporcional al cuadrado de la distancia.',
            hint: 'La fuerza disminuye rápidamente con la distancia.',
            setup: () => {
              state.charges = [
                new Charge(1, 1, 300, 270, '#22d3ee'),
                new Charge(2, 1, 500, 270, '#22d3ee')
              ];
              state.visualization.showPairForces = true;
            }
          },
          {
            type: 'click',
            question: 'Haz clic en la carga que experimenta la mayor fuerza neta.',
            targetPoint: { x: 400, y: 200 },
            tolerance: 30,
            explanation: 'En un sistema asimétrico, las cargas en posiciones que las exponen a múltiples fuerzas pueden experimentar fuerzas netas mayores.',
            hint: 'Considera todas las fuerzas que actúan sobre cada carga.',
            setup: () => {
              state.charges = [
                new Charge(1, 1, 300, 270, '#22d3ee'),
                new Charge(2, -2, 400, 200, '#fb7185'),
                new Charge(3, 1, 500, 270, '#22d3ee')
              ];
              state.visualization.showPairForces = true;
              state.visualization.showNetForces = true;
            }
          },
          {
            type: 'numeric',
            question: 'Dos cargas de +2 μC están separadas 0.05 m. ¿Cuál es la magnitud de la fuerza entre ellas? (En N)',
            correct: 14.392,
            tolerance: 1,
            unit: 'N',
            explanation: 'F = k*q₁*q₂/r² = (8.99×10⁹)(2×10⁻⁶)(2×10⁻⁶)/(0.05)² = 14.392 N',
            hint: 'Usa la ley de Coulomb: F = k*q₁*q₂/r²',
            setup: () => {
              state.charges = [
                new Charge(1, 2, 375, 270, '#22d3ee'),
                new Charge(2, 2, 425, 270, '#22d3ee')
              ];
              state.visualization.showPairForces = true;
            }
          }
        ]
      }
    };
  }
  
  startExercise(exerciseId) {
    const exercise = this.exercises[exerciseId];
    if (!exercise) return false;
    
    state.exercise.currentExercise = exerciseId;
    state.exercise.currentQuestionIndex = 0;
    state.exercise.questions = exercise.questions;
    state.exercise.score = 0;
    state.exercise.hintsUsed = 0;
    state.exercise.isActive = true;
    state.exercise.userAnswers = [];
    state.exercise.targetPoint = null;
    
    return true;
  }
  
  getCurrentQuestion() {
    if (!state.exercise.isActive || !state.exercise.questions) return null;
    return state.exercise.questions[state.exercise.currentQuestionIndex];
  }
  
  checkAnswer(userAnswer) {
    const question = this.getCurrentQuestion();
    if (!question) return { correct: false, explanation: '' };
    
    let isCorrect = false;
    let feedback = '';
    
    switch (question.type) {
      case 'multiple-choice':
        isCorrect = userAnswer === question.correct;
        feedback = question.explanation;
        break;
        
      case 'numeric':
        const numericAnswer = parseFloat(userAnswer);
        const correctAnswer = question.correct;
        const tolerance = question.tolerance || 0;
        isCorrect = Math.abs(numericAnswer - correctAnswer) <= tolerance;
        feedback = question.explanation;
        break;
        
      case 'click':
        const target = question.targetPoint;
        const distance = Math.hypot(userAnswer.x - target.x, userAnswer.y - target.y);
        isCorrect = distance <= question.tolerance;
        feedback = question.explanation;
        break;
    }
    
    // Registrar respuesta
    state.exercise.userAnswers.push({
      questionIndex: state.exercise.currentQuestionIndex,
      userAnswer,
      correct: isCorrect,
      hintsUsed: state.exercise.hintsUsed
    });
    
    if (isCorrect) {
      state.exercise.score++;
    }
    
    return { correct: isCorrect, explanation: feedback };
  }
  
  nextQuestion() {
    state.exercise.currentQuestionIndex++;
    state.exercise.hintsUsed = 0; // Reset hints for new question
    return state.exercise.currentQuestionIndex < state.exercise.questions.length;
  }
  
  getHint() {
    const question = this.getCurrentQuestion();
    if (question && question.hint) {
      state.exercise.hintsUsed++;
      return question.hint;
    }
    return null;
  }
  
  getResults() {
    const totalQuestions = state.exercise.questions.length;
    const score = state.exercise.score;
    const percentage = Math.round((score / totalQuestions) * 100);
    
    return {
      score,
      totalQuestions,
      percentage,
      passed: percentage >= 70
    };
  }
  
  setupQuestion() {
    const question = this.getCurrentQuestion();
    if (question && question.setup) {
      question.setup();
    }
  }
  
  endExercise() {
    state.exercise.isActive = false;
    state.exercise.currentExercise = null;
    state.exercise.targetPoint = null;
  }
}

// Clase para manejo de la interfaz de usuario
class UIManager {
  constructor() {
    this.elements = this.initializeElements();
    this.setupEventListeners();
  }
  
  initializeElements() {
    return {
      stage: document.getElementById('stage'),
      canvas: document.getElementById('canvas'),
      ctx: document.getElementById('canvas').getContext('2d'),
      
      // Controles de modo de simulación
      simulationTypeSelect: document.getElementById('simulationType'),
      pointChargeSection: document.getElementById('pointChargeSection'),
      continuousDistributionSection: document.getElementById('continuousDistributionSection'),
      distributionsList: document.getElementById('distributionsList'),
      chargesListSection: document.getElementById('chargesList'),
      modeIndicator: document.getElementById('modeIndicator'),
      
      // Análisis de superposición mixta
      mixedAnalysisSection: document.getElementById('mixedAnalysis'),
      showContributionsCheckbox: document.getElementById('showContributions'),
      showResultantCheckbox: document.getElementById('showResultant'),
      fieldAnalysisDiv: document.getElementById('fieldAnalysis'),
      
      // Controles de canvas
      widthInput: document.getElementById('w'),
      heightInput: document.getElementById('h'),
      backgroundInput: document.getElementById('bg'),
      
      // Controles de carga
      addButton: document.getElementById('add'),
      clearButton: document.getElementById('clear'),
      magnitudeInput: document.getElementById('mag'),
      signSelect: document.getElementById('sign'),
      colorInput: document.getElementById('clr'),
      
      // Controles de distribuciones continuas
      distributionTypeSelect: document.getElementById('distributionType'),
      chargeDensityInput: document.getElementById('chargeDensity'),
      addDistributionButton: document.getElementById('addDistribution'),
      clearDistributionsButton: document.getElementById('clearDistributions'),
      
      // Parámetros específicos de distribuciones
      lineParams: document.getElementById('lineParams'),
      lineLengthInput: document.getElementById('lineLength'),
      ringParams: document.getElementById('ringParams'),
      ringRadiusInput: document.getElementById('ringRadius'),
      diskParams: document.getElementById('diskParams'),
      diskRadiusInput: document.getElementById('diskRadius'),
      sphereParams: document.getElementById('sphereParams'),
      sphereRadiusInput: document.getElementById('sphereRadius'),
      cylinderParams: document.getElementById('cylinderParams'),
      cylinderRadiusInput: document.getElementById('cylinderRadius'),
      platesParams: document.getElementById('platesParams'),
      plateWidthInput: document.getElementById('plateWidth'),
      plateSeparationInput: document.getElementById('plateSeparation'),
      
      // Controles de visualización
      vectorsCheckbox: document.getElementById('toggleVectors'),
      labelsCheckbox: document.getElementById('toggleLabels'),
      pairForcesCheckbox: document.getElementById('togglePairForces'),
      netForcesCheckbox: document.getElementById('toggleNetForces'),
      probeCheckbox: document.getElementById('toggleProbe'),
      fieldLinesCheckbox: document.getElementById('toggleLines'),
      
      // Otros elementos
      scaleInput: document.getElementById('scale'),
      probeHud: document.getElementById('probeHud'),
      chargesList: document.getElementById('charges'),
      distributionsListContainer: document.getElementById('distributions'),
      pngButton: document.getElementById('pngBtn'),
      jsonButton: document.getElementById('jsonBtn'),
      saveConfigBtn: document.getElementById('saveConfigBtn'),
      loadConfigBtn: document.getElementById('loadConfigBtn'),
      loadConfigInput: document.getElementById('loadConfigInput'),
      
      // Elementos de ejercicios interactivos
      exerciseSection: document.getElementById('exerciseSection'),
      exerciseSelect: document.getElementById('exerciseSelect'),
      exerciseContent: document.getElementById('exerciseContent'),
      exerciseTitle: document.getElementById('exerciseTitle'),
      exerciseProgress: document.getElementById('exerciseProgress'),
      progressFill: document.getElementById('progressFill'),
      exerciseDescription: document.getElementById('exerciseDescription'),
      exerciseQuestion: document.getElementById('exerciseQuestion'),
      multipleChoice: document.getElementById('multipleChoice'),
      optionA: document.getElementById('optionA'),
      optionB: document.getElementById('optionB'),
      optionC: document.getElementById('optionC'),
      optionD: document.getElementById('optionD'),
      numericAnswer: document.getElementById('numericAnswer'),
      numericInput: document.getElementById('numericInput'),
      unitLabel: document.getElementById('unitLabel'),
      clickAnswer: document.getElementById('clickAnswer'),
      clickFeedback: document.getElementById('clickFeedback'),
      hintBtn: document.getElementById('hintBtn'),
      submitAnswer: document.getElementById('submitAnswer'),
      nextQuestion: document.getElementById('nextQuestion'),
      exerciseFeedback: document.getElementById('exerciseFeedback'),
      feedbackContent: document.getElementById('feedbackContent'),
      hintContent: document.getElementById('hintContent'),
      hintText: document.getElementById('hintText'),
      exerciseResults: document.getElementById('exerciseResults'),
      finalScore: document.getElementById('finalScore'),
      scorePercentage: document.getElementById('scorePercentage'),
      restartExercise: document.getElementById('restartExercise'),
      selectNewExercise: document.getElementById('selectNewExercise'),
    };
  }
  
  setupEventListeners() {
    // Simulation mode toggle
    this.elements.simulationTypeSelect.addEventListener('change', (e) => {
      state.simulationMode = e.target.value;
      simulator.toggleSimulationMode();
    });
    
    // Distribution type change
    this.elements.distributionTypeSelect.addEventListener('change', (e) => {
      simulator.updateDistributionParameters(e.target.value);
    });
    
    // Mixed mode analysis controls
    this.elements.showContributionsCheckbox.addEventListener('change', (e) => {
      state.visualization.showContributions = e.target.checked;
      simulator.draw();
    });
    
    this.elements.showResultantCheckbox.addEventListener('change', (e) => {
      state.visualization.showResultant = e.target.checked;
      simulator.draw();
    });
    
    // Canvas size controls
    this.elements.widthInput.addEventListener('input', () => {
      state.canvas.width = Number(this.elements.widthInput.value);
      simulator.setCanvasSize();
      simulator.draw();
    });
    
    this.elements.heightInput.addEventListener('input', () => {
      state.canvas.height = Number(this.elements.heightInput.value);
      simulator.setCanvasSize();
      simulator.draw();
    });
    
    // Charge controls
    this.elements.addButton.addEventListener('click', () => simulator.addCharge());
    this.elements.clearButton.addEventListener('click', () => simulator.clearCharges());
    
    // Distribution controls
    this.elements.addDistributionButton.addEventListener('click', () => simulator.addDistribution());
    this.elements.clearDistributionsButton.addEventListener('click', () => simulator.clearDistributions());
    
    // Visualization toggles
    this.elements.vectorsCheckbox.addEventListener('change', (e) => {
      state.visualization.showVectors = e.target.checked;
      simulator.draw();
    });
    
    this.elements.labelsCheckbox.addEventListener('change', (e) => {
      state.visualization.showLabels = e.target.checked;
      simulator.draw();
    });
    
    this.elements.pairForcesCheckbox.addEventListener('change', (e) => {
      state.visualization.showPairForces = e.target.checked;
      simulator.draw();
    });
    
    this.elements.netForcesCheckbox.addEventListener('change', (e) => {
      state.visualization.showNetForces = e.target.checked;
      simulator.draw();
    });
    
    this.elements.probeCheckbox.addEventListener('change', (e) => {
      state.visualization.showProbe = e.target.checked;
      simulator.updateProbeDisplay();
      simulator.draw();
    });
    
    this.elements.fieldLinesCheckbox.addEventListener('change', (e) => {
      state.visualization.showFieldLines = e.target.checked;
      simulator.draw();
    });
    
    // Scale input
    this.elements.scaleInput.addEventListener('input', (e) => {
      const value = Number(e.target.value);
      if (value > 0) {
        state.physics.scale = value;
        simulator.draw();
      }
    });
    
    // Export buttons
    this.elements.pngButton.addEventListener('click', () => simulator.exportPNG());
    this.elements.jsonButton.addEventListener('click', () => simulator.exportJSON());
    
    // Config buttons
    this.elements.saveConfigBtn.addEventListener('click', () => simulator.saveConfiguration());
    this.elements.loadConfigBtn.addEventListener('click', () => simulator.loadConfiguration());
    this.elements.loadConfigInput.addEventListener('change', (e) => simulator.handleConfigFile(e));
    
    // Exercise event listeners
    this.elements.exerciseSelect.addEventListener('change', (e) => {
      if (e.target.value) {
        simulator.startExercise(e.target.value);
      }
    });
    
    this.elements.hintBtn.addEventListener('click', () => {
      simulator.showHint();
    });
    
    this.elements.submitAnswer.addEventListener('click', () => {
      simulator.submitAnswer();
    });
    
    this.elements.nextQuestion.addEventListener('click', () => {
      simulator.nextExerciseQuestion();
    });
    
    this.elements.restartExercise.addEventListener('click', () => {
      const exerciseId = state.exercise.currentExercise;
      if (exerciseId) {
        simulator.startExercise(exerciseId);
      }
    });
    
    this.elements.selectNewExercise.addEventListener('click', () => {
      simulator.endExercise();
    });
    
    // Canvas mouse events
    this.setupCanvasEvents();
  }
  
  setupCanvasEvents() {
    const canvas = this.elements.canvas;
    const getCanvasPoint = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    };
    
    const tryStartDrag = (x, y) => {
      if (state.exercise.isActive) {
        const question = simulator.exerciseManager.getCurrentQuestion();
        if (question && question.type === 'click') {
          simulator.handleExerciseClick(x, y);
          return false;
        }
      }
      
      if (state.simulationMode === 'point-charges' || state.simulationMode === 'mixed') {
        const charge = simulator.getChargeAt(x, y);
        if (charge) {
          state.interaction.dragging = charge;
          state.interaction.dragType = 'charge';
          state.interaction.dragOffset.x = x - charge.x;
          state.interaction.dragOffset.y = y - charge.y;
          return true;
        }
      }
      
      if (state.simulationMode === 'continuous-distributions' || state.simulationMode === 'mixed') {
        const distribution = simulator.getDistributionAt(x, y);
        if (distribution) {
          state.interaction.dragging = distribution;
          state.interaction.dragType = 'distribution';
          state.interaction.dragOffset.x = x - distribution.position.x;
          state.interaction.dragOffset.y = y - distribution.position.y;
          return true;
        }
      }
      
      return false;
    };
    
    const updateInteractionPosition = (x, y) => {
      const isInsideCanvas = x >= 0 && x <= state.canvas.width && y >= 0 && y <= state.canvas.height;
      
      if (isInsideCanvas) {
        state.interaction.mouse.x = x;
        state.interaction.mouse.y = y;
        state.interaction.mouseInsideCanvas = true;
      } else {
        state.interaction.mouseInsideCanvas = false;
      }
      
      if (state.interaction.dragging) {
        const newX = x - state.interaction.dragOffset.x;
        const newY = y - state.interaction.dragOffset.y;
        state.interaction.dragging.moveTo(newX, newY, state.canvas.width, state.canvas.height);
        
        if (state.interaction.dragType === 'charge') {
          this.updateChargesList();
        } else if (state.interaction.dragType === 'distribution') {
          this.updateDistributionsList();
        }
      }
      
      simulator.draw();
    };
    
    const endDrag = () => {
      state.interaction.dragging = null;
      state.interaction.dragType = null;
      state.interaction.activeTouchId = null;
    };
    
    canvas.addEventListener('mousedown', (e) => {
      const { x, y } = getCanvasPoint(e.clientX, e.clientY);
      tryStartDrag(x, y);
    });
    
    window.addEventListener('mousemove', (e) => {
      const { x, y } = getCanvasPoint(e.clientX, e.clientY);
      updateInteractionPosition(x, y);
    });
    
    window.addEventListener('mouseup', () => {
      endDrag();
    });
    
    // Soporte táctil: permite arrastrar sin bloquear el desplazamiento cuando no se arrastra nada
    canvas.addEventListener('touchstart', (e) => {
      if (e.targetTouches.length === 0) {
        return;
      }
      
      const touch = e.targetTouches[0];
      const { x, y } = getCanvasPoint(touch.clientX, touch.clientY);
      const startedDrag = tryStartDrag(x, y);
      
      if (startedDrag) {
        state.interaction.activeTouchId = touch.identifier;
        state.interaction.mouseInsideCanvas = true;
        e.preventDefault();
      } else {
        state.interaction.activeTouchId = null;
      }
    }, { passive: false });
    
    canvas.addEventListener('touchmove', (e) => {
      if (state.interaction.activeTouchId === null) {
        return;
      }
      
      const activeTouch = Array.from(e.touches).find(t => t.identifier === state.interaction.activeTouchId);
      if (!activeTouch) {
        return;
      }
      
      const { x, y } = getCanvasPoint(activeTouch.clientX, activeTouch.clientY);
      e.preventDefault();
      updateInteractionPosition(x, y);
    }, { passive: false });
    
    const clearTouchDrag = () => {
      if (state.interaction.activeTouchId !== null || state.interaction.dragging) {
        state.interaction.mouseInsideCanvas = false;
        endDrag();
        simulator.draw();
      }
    };
    
    window.addEventListener('touchend', (e) => {
      if (state.interaction.activeTouchId === null) {
        return;
      }
      
      const stillActive = Array.from(e.touches).some(t => t.identifier === state.interaction.activeTouchId);
      if (!stillActive) {
        clearTouchDrag();
      }
    });
    
    window.addEventListener('touchcancel', clearTouchDrag);
    
    // Canvas-specific mouse events for better probe handling
    canvas.addEventListener('mouseenter', () => {
      state.interaction.mouseInsideCanvas = true;
      simulator.draw();
    });
    
    canvas.addEventListener('mouseleave', () => {
      state.interaction.mouseInsideCanvas = false;
      simulator.draw();
    });
  }
  
  updateChargesList() {
    this.elements.chargesList.innerHTML = '';
    
    state.charges.forEach(charge => {
      const card = document.createElement('div');
      card.className = 'card';
      
      const info = charge.getInfo();
      card.innerHTML = `
        <div>
          <strong>Q${info.id} = ${info.charge > 0 ? '+' : ''}${info.charge}C</strong>
          <small>Posición: (${info.position.x}, ${info.position.y})</small>
        </div>
        <div class="actions">
          <button class="btn" data-action="edit" data-id="${charge.id}">Editar</button>
          <button class="btn danger" data-action="delete" data-id="${charge.id}">Eliminar</button>
        </div>
      `;
      
      // Event listeners for edit and delete
      card.querySelector('[data-action="edit"]').addEventListener('click', () => {
        const newValue = prompt('Nueva magnitud (usa signo + o -):', charge.q);
        if (newValue !== null) {
          const numValue = Number(newValue);
          if (!isNaN(numValue)) {
            charge.q = numValue;
            charge.color = numValue > 0 ? '#fbbf24' : '#fb7185';
            simulator.draw();
            this.updateChargesList();
          }
        }
      });
      
      card.querySelector('[data-action="delete"]').addEventListener('click', () => {
        const index = state.charges.findIndex(c => c.id === charge.id);
        if (index !== -1) {
          state.charges.splice(index, 1);
          simulator.draw();
          this.updateChargesList();
        }
      });
      
      this.elements.chargesList.appendChild(card);
    });
  }
  
  updateDistributionsList() {
    this.elements.distributionsListContainer.innerHTML = '';
    
    state.distributions.forEach(distribution => {
      const card = document.createElement('div');
      card.className = 'card';
      
      const info = distribution.getInfo();
      const typeNames = {
        'line-infinite': 'Línea infinita',
        'line-finite': 'Línea finita',
        'ring': 'Anillo',
        'disk': 'Disco',
        'sphere': 'Esfera',
        'cylinder': 'Cilindro infinito',
        'parallel-plates': 'Placas paralelas'
      };
      
      const units = {
        'line-infinite': 'C/m',
        'line-finite': 'C/m',
        'ring': 'C/m',
        'disk': 'C/m²',
        'sphere': 'C/m³',
        'cylinder': 'C/m²',
        'parallel-plates': 'C/m²'
      };
      
      card.innerHTML = `
        <div>
          <strong>${typeNames[info.type]} ${info.id}</strong>
          <small>Densidad: ${info.density.toExponential(2)} ${units[info.type]}</small>
          <small>Posición: (${Math.round(info.position.x)}, ${Math.round(info.position.y)})</small>
        </div>
        <div class="actions">
          <button class="btn" data-action="edit-dist" data-id="${distribution.id}">Editar</button>
          <button class="btn danger" data-action="delete-dist" data-id="${distribution.id}">Eliminar</button>
        </div>
      `;
      
      // Event listeners for edit and delete
      card.querySelector('[data-action="edit-dist"]').addEventListener('click', () => {
        const newDensity = prompt('Nueva densidad de carga:', distribution.chargeDensity);
        if (newDensity !== null) {
          const numValue = Number(newDensity);
          if (!isNaN(numValue)) {
            distribution.chargeDensity = numValue;
            distribution.color = distribution.getDefaultColor();
            simulator.draw();
            this.updateDistributionsList();
          }
        }
      });
      
      card.querySelector('[data-action="delete-dist"]').addEventListener('click', () => {
        const index = state.distributions.findIndex(d => d.id === distribution.id);
        if (index !== -1) {
          state.distributions.splice(index, 1);
          simulator.draw();
          this.updateDistributionsList();
        }
      });
      
      this.elements.distributionsListContainer.appendChild(card);
    });
  }
  
  updateProbeDisplay() {
    if (!state.visualization.showProbe || !this.elements.probeHud) return;
    
    // Only show probe data if mouse is inside canvas
    if (!state.interaction.mouseInsideCanvas) {
      this.elements.probeHud.innerHTML = `
        <div><strong>Sonda</strong></div>
        <div style="color: #9ca3af; font-style: italic;">Mueva el cursor sobre el lienzo</div>
      `;
      return;
    }
    
    const { x, y } = state.interaction.mouse;
    
    // Determinar qué datos usar según el modo
    let charges = [];
    let distributions = [];
    
    if (state.simulationMode === 'point-charges') {
      charges = state.charges;
      distributions = [];
    } else if (state.simulationMode === 'continuous-distributions') {
      charges = [];
      distributions = state.distributions;
    } else if (state.simulationMode === 'mixed') {
      charges = state.charges;
      distributions = state.distributions;
    } else if (state.simulationMode === 'exercises') {
      // En modo ejercicios, usar las cargas y distribuciones del ejercicio actual
      charges = state.charges;
      distributions = state.distributions;
    }
    
    const field = PhysicsEngine.electricFieldAt(x, y, charges, state.physics.scale, distributions);
    
    // Calcular contribuciones separadas para el modo mixto
    let probeInfo = `
      <div><strong>Sonda</strong></div>
      <div>Posición: (${Math.round(x)}, ${Math.round(y)}) px</div>
      <div>E total: ${field.magnitude.toExponential(2)} N/C</div>
      <div style="font-size: 11px; margin-top: 2px;">
        <span style="color: #22d3ee;">Eₓ: ${field.Ex.toExponential(2)} î</span>
      </div>
      <div style="font-size: 11px;">
        <span style="color: #fb7185;">Eᵧ: ${field.Ey.toExponential(2)} ĵ</span>
      </div>
    `;
    
    if (state.simulationMode === 'mixed' && (charges.length > 0 || distributions.length > 0)) {
      // Mostrar contribuciones separadas
      const fieldCharges = PhysicsEngine.electricFieldAt(x, y, charges, state.physics.scale, []);
      const fieldDistributions = PhysicsEngine.electricFieldAt(x, y, [], state.physics.scale, distributions);
      
      probeInfo += `
        <div class="probe-mixed-info">
          <div class="probe-charges">E(cargas): ${fieldCharges.magnitude.toExponential(1)} N/C</div>
          <div class="probe-distributions">E(distrib): ${fieldDistributions.magnitude.toExponential(1)} N/C</div>
        </div>
      `;
      
      // Mostrar porcentaje de contribución
      const totalMag = field.magnitude;
      if (totalMag > 0) {
        const chargesPct = ((fieldCharges.magnitude / totalMag) * 100).toFixed(1);
        const distPct = ((fieldDistributions.magnitude / totalMag) * 100).toFixed(1);
        
        probeInfo += `
          <div style="font-size: 10px; margin-top: 2px; opacity: 0.8;">
            Contribución: ${chargesPct}% / ${distPct}%
          </div>
        `;
      }
    }
    
    this.elements.probeHud.innerHTML = probeInfo;
  }
}

// Clase principal del simulador
class ElectricFieldSimulator {
  constructor() {
    this.ui = new UIManager();
    this.renderer = new Renderer(this.ui.elements.ctx);
    this.exerciseManager = new ExerciseManager();
    this.nextChargeId = 1;
    this.nextDistributionId = 1;
    this.initialize();
  }
  
  initialize() {
    this.setCanvasSize();
    this.convertChargesData(); // Convertir datos existentes a objetos Charge
    this.updateNextChargeId(); // Calcular el siguiente ID de carga
    this.updateNextDistributionId(); // Calcular el siguiente ID de distribución
    this.ui.updateChargesList();
    this.ui.updateDistributionsList(); // Inicializar lista de distribuciones
    this.toggleSimulationMode(); // Inicializar el modo de simulación
    this.draw();
  }
  
  convertChargesData() {
    // Convertir los datos existentes en el state a objetos Charge
    state.charges = state.charges.map(data => 
      new Charge(data.id, data.q, data.x, data.y, data.color)
    );
  }
  
  setCanvasSize() {
    const canvas = this.ui.elements.canvas;
    const dpr = window.devicePixelRatio || 1;
    
    canvas.style.width = state.canvas.width + 'px';
    canvas.style.height = state.canvas.height + 'px';
    canvas.width = Math.floor(state.canvas.width * dpr);
    canvas.height = Math.floor(state.canvas.height * dpr);
    
    this.ui.elements.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ui.elements.stage.style.width = state.canvas.width + 'px';
    this.ui.elements.stage.style.height = state.canvas.height + 'px';
  }
  
  addCharge() {
    const magnitude = Number(this.ui.elements.magnitudeInput.value) || 1;
    const sign = this.ui.elements.signSelect.value === '-' ? -1 : 1;
    const charge = magnitude * sign;
    
    const id = this.nextChargeId++;
    
    // Posición aleatoria cerca del centro
    const centerX = state.canvas.width / 2;
    const centerY = state.canvas.height / 2;
    const x = Math.max(40, Math.min(state.canvas.width - 40, centerX + (Math.random() * 80 - 40)));
    const y = Math.max(40, Math.min(state.canvas.height - 40, centerY + (Math.random() * 80 - 40)));
    
    const newCharge = new Charge(id, charge, x, y);
    state.charges.push(newCharge);
    
    this.ui.updateChargesList();
    this.draw();
  }
  
  clearCharges() {
    state.charges = [];
    this.ui.updateChargesList();
    this.draw();
  }
  
  toggleSimulationMode() {
    // Ocultar análisis mixto por defecto
    this.ui.elements.mixedAnalysisSection.style.display = 'none';
    // Ocultar ejercicios por defecto
    this.ui.elements.exerciseSection.style.display = 'none';
    
    if (state.simulationMode === 'point-charges') {
      // Solo cargas puntuales
      this.ui.elements.pointChargeSection.style.display = 'block';
      this.ui.elements.continuousDistributionSection.style.display = 'none';
      this.ui.elements.chargesListSection.style.display = 'block';
      this.ui.elements.distributionsList.style.display = 'none';
      this.ui.elements.modeIndicator.textContent = 'Cargas Puntuales';
      this.ui.elements.modeIndicator.style.backgroundColor = 'rgba(34, 211, 238, 0.2)';
      this.ui.elements.modeIndicator.style.borderColor = 'rgba(34, 211, 238, 0.5)';
      this.ui.elements.modeIndicator.style.color = '#22d3ee';
    } else if (state.simulationMode === 'continuous-distributions') {
      // Solo distribuciones continuas
      this.ui.elements.pointChargeSection.style.display = 'none';
      this.ui.elements.continuousDistributionSection.style.display = 'block';
      this.ui.elements.chargesListSection.style.display = 'none';
      this.ui.elements.distributionsList.style.display = 'block';
      this.ui.elements.modeIndicator.textContent = 'Distribuciones Continuas';
      this.ui.elements.modeIndicator.style.backgroundColor = 'rgba(251, 113, 133, 0.2)';
      this.ui.elements.modeIndicator.style.borderColor = 'rgba(251, 113, 133, 0.5)';
      this.ui.elements.modeIndicator.style.color = '#fb7185';
      this.updateDistributionParameters(this.ui.elements.distributionTypeSelect.value);
    } else if (state.simulationMode === 'mixed') {
      // Superposición mixta: ambos tipos visibles
      this.ui.elements.pointChargeSection.style.display = 'block';
      this.ui.elements.continuousDistributionSection.style.display = 'block';
      this.ui.elements.chargesListSection.style.display = 'block';
      this.ui.elements.distributionsList.style.display = 'block';
      this.ui.elements.mixedAnalysisSection.style.display = 'block'; // Mostrar análisis
      this.ui.elements.modeIndicator.textContent = 'Superposición Mixta';
      this.ui.elements.modeIndicator.style.backgroundColor = 'rgba(34, 197, 94, 0.2)';
      this.ui.elements.modeIndicator.style.borderColor = 'rgba(34, 197, 94, 0.5)';
      this.ui.elements.modeIndicator.style.color = '#22c55e';
      this.updateDistributionParameters(this.ui.elements.distributionTypeSelect.value);
    } else if (state.simulationMode === 'exercises') {
      // Modo ejercicios interactivos
      this.ui.elements.pointChargeSection.style.display = 'none';
      this.ui.elements.continuousDistributionSection.style.display = 'none';
      this.ui.elements.chargesListSection.style.display = 'none';
      this.ui.elements.distributionsList.style.display = 'none';
      this.ui.elements.exerciseSection.style.display = 'block';
      this.ui.elements.modeIndicator.textContent = 'Ejercicios Interactivos';
      this.ui.elements.modeIndicator.style.backgroundColor = 'rgba(251, 191, 36, 0.2)';
      this.ui.elements.modeIndicator.style.borderColor = 'rgba(251, 191, 36, 0.5)';
      this.ui.elements.modeIndicator.style.color = '#fbbf24';
      
      // Reiniciar cualquier ejercicio activo
      if (state.exercise.isActive) {
        this.endExercise();
      }
    }
    this.draw();
  }
  
  updateDistributionParameters(distributionType) {
    // Ocultar todos los parámetros
    this.ui.elements.lineParams.style.display = 'none';
    this.ui.elements.ringParams.style.display = 'none';
    this.ui.elements.diskParams.style.display = 'none';
    this.ui.elements.sphereParams.style.display = 'none';
    this.ui.elements.cylinderParams.style.display = 'none';
    this.ui.elements.platesParams.style.display = 'none';
    
    // Mostrar parámetros específicos
    switch (distributionType) {
      case 'line-finite':
        this.ui.elements.lineParams.style.display = 'block';
        break;
      case 'ring':
        this.ui.elements.ringParams.style.display = 'block';
        break;
      case 'disk':
        this.ui.elements.diskParams.style.display = 'block';
        break;
      case 'sphere':
        this.ui.elements.sphereParams.style.display = 'block';
        break;
      case 'cylinder':
        this.ui.elements.cylinderParams.style.display = 'block';
        break;
      case 'parallel-plates':
        this.ui.elements.platesParams.style.display = 'block';
        break;
      // line-infinite no necesita parámetros adicionales
    }
  }
  
  addDistribution() {
    const type = this.ui.elements.distributionTypeSelect.value;
    const density = Number(this.ui.elements.chargeDensityInput.value) || 1e-3;
    
    const id = this.nextDistributionId++;
    
    // Posición cerca del centro
    const centerX = state.canvas.width / 2;
    const centerY = state.canvas.height / 2;
    const position = {
      x: centerX + (Math.random() * 100 - 50),
      y: centerY + (Math.random() * 100 - 50)
    };
    
    let distribution;
    
    switch (type) {
      case 'line-infinite':
        distribution = new InfiniteLine(id, density, position, 'vertical');
        break;
      case 'line-finite':
        const length = Number(this.ui.elements.lineLengthInput.value) || 2;
        distribution = new FiniteLine(id, density, position, length, 'horizontal');
        break;
      case 'ring':
        const ringRadius = Number(this.ui.elements.ringRadiusInput.value) || 1;
        distribution = new ChargedRing(id, density, position, ringRadius);
        break;
      case 'disk':
        const diskRadius = Number(this.ui.elements.diskRadiusInput.value) || 1;
        distribution = new ChargedDisk(id, density, position, diskRadius);
        break;
      case 'sphere':
        const sphereRadius = Number(this.ui.elements.sphereRadiusInput.value) || 1;
        distribution = new ChargedSphere(id, density, position, sphereRadius);
        break;
      case 'cylinder':
        const cylinderRadius = Number(this.ui.elements.cylinderRadiusInput.value) || 1;
        distribution = new InfiniteCylinder(id, density, position, cylinderRadius);
        break;
      case 'parallel-plates':
        const plateWidth = Number(this.ui.elements.plateWidthInput.value) || 3;
        const plateSeparation = Number(this.ui.elements.plateSeparationInput.value) || 2;
        distribution = new ParallelPlates(id, density, position, plateWidth, plateSeparation);
        break;
      default:
        return;
    }
    
    state.distributions.push(distribution);
    this.ui.updateDistributionsList();
    this.draw();
  }
  
  clearDistributions() {
    state.distributions = [];
    this.ui.updateDistributionsList();
    this.draw();
  }
  
  getDistributionAt(x, y) {
    // Buscar desde el final para dar prioridad a las distribuciones más recientes
    for (let i = state.distributions.length - 1; i >= 0; i--) {
      if (state.distributions[i].containsPoint(x, y)) {
        return state.distributions[i];
      }
    }
    return null;
  }
  
  getChargeAt(x, y) {
    // Buscar desde el final para dar prioridad a las cargas más recientes
    for (let i = state.charges.length - 1; i >= 0; i--) {
      if (state.charges[i].containsPoint(x, y)) {
        return state.charges[i];
      }
    }
    return null;
  }
  
  draw() {
    this.renderer.clear();
    this.renderer.drawBackground();
    
    // Determinar qué datos usar según el modo
    let charges = [];
    let distributions = [];
    
    if (state.simulationMode === 'point-charges') {
      charges = state.charges;
      distributions = [];
    } else if (state.simulationMode === 'continuous-distributions') {
      charges = [];
      distributions = state.distributions;
    } else if (state.simulationMode === 'mixed') {
      charges = state.charges;
      distributions = state.distributions;
    } else if (state.simulationMode === 'exercises') {
      // En modo ejercicios, mostrar las cargas y distribuciones del ejercicio actual
      charges = state.charges;
      distributions = state.distributions;
    }
    
    // Renderizar distribuciones continuas primero (como fondo)
    if (distributions.length > 0) {
      this.renderer.drawDistributions(distributions, state.physics.scale);
    }
    
    if (state.visualization.showFieldLines) {
      this.renderer.drawFieldLines(charges, state.physics.scale, distributions);
    }
    
    if (state.visualization.showVectors) {
      this.renderer.drawElectricField(charges, state.physics.scale, distributions);
      // Dibujar leyenda de colores para la magnitud del campo
      this.renderer.drawFieldColorLegend();
    }
    
    if (state.visualization.showPairForces && charges.length > 1) {
      this.renderer.drawPairForces(charges, state.physics.scale);
    }
    
    if (state.visualization.showNetForces && charges.length > 1) {
      // Pass any existing labels from pair forces to avoid overlap
      const existingLabels = this.renderer.getLastPlacedLabels ? this.renderer.getLastPlacedLabels() : [];
      this.renderer.drawNetForces(charges, state.physics.scale, existingLabels);
    }
    
    this.renderer.drawCharges(charges, state.visualization.showLabels);
    
    if (state.visualization.showProbe) {
      this.updateProbeDisplay();
    }
  }
  
  updateProbeDisplay() {
    this.ui.updateProbeDisplay();
  }
  
  exportPNG() {
    const link = document.createElement('a');
    link.download = 'simulador-campo-electrico.png';
    link.href = this.ui.elements.canvas.toDataURL('image/png');
    link.click();
  }
  
  exportJSON() {
    const data = {
      metadata: {
        version: '2.0',
        timestamp: new Date().toISOString(),
        scale_m_per_px: state.physics.scale,
        canvas_size: {
          width: state.canvas.width,
          height: state.canvas.height
        }
      },
      charges: state.charges.map(charge => ({
        id: charge.id,
        charge: charge.q,
        position: { x: charge.x, y: charge.y },
        color: charge.color
      })),
      settings: {
        visualization: state.visualization,
        physics: state.physics
      }
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'simulacion-campo-electrico.json';
    link.click();
    URL.revokeObjectURL(url);
  }
  
  // Guardar configuración completa
  saveConfiguration() {
    const config = {
      metadata: {
        version: '2.0',
        type: 'configuration',
        timestamp: new Date().toISOString(),
        description: 'Configuración completa del simulador de campos eléctricos'
      },
      simulationMode: state.simulationMode,
      canvas: {
        width: state.canvas.width,
        height: state.canvas.height,
        background: state.canvas.background
      },
      charges: state.charges.map(charge => ({
        id: charge.id,
        q: charge.q,
        x: charge.x,
        y: charge.y,
        color: charge.color,
        radius: charge.radius
      })),
      distributions: state.distributions.map(dist => ({
        id: dist.id,
        type: dist.type,
        chargeDensity: dist.chargeDensity,
        parameters: dist.parameters,
        position: dist.position,
        color: dist.color,
        visible: dist.visible
      })),
      visualization: {
        showVectors: state.visualization.showVectors,
        showLabels: state.visualization.showLabels,
        showPairForces: state.visualization.showPairForces,
        showNetForces: state.visualization.showNetForces,
        showProbe: state.visualization.showProbe,
        showFieldLines: state.visualization.showFieldLines,
        showContributions: state.visualization.showContributions,
        showResultant: state.visualization.showResultant
      },
      physics: {
        scale: state.physics.scale
      }
    };
    
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `config-simulador-${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    // Mostrar mensaje de confirmación
    this.showMessage('Configuración guardada exitosamente', 'success');
  }
  
  // Abrir selector de archivo para cargar configuración
  loadConfiguration() {
    this.ui.elements.loadConfigInput.click();
  }
  
  // Manejar archivo de configuración seleccionado
  handleConfigFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const config = JSON.parse(e.target.result);
        this.applyConfiguration(config);
      } catch (error) {
        console.error('Error al cargar configuración:', error);
        this.showMessage('Error al cargar el archivo de configuración', 'error');
      }
    };
    reader.readAsText(file);
    
    // Limpiar el input para permitir cargar el mismo archivo de nuevo
    event.target.value = '';
  }
  
  // Aplicar configuración cargada
  applyConfiguration(config) {
    // Validar que es un archivo de configuración válido
    if (!config.metadata || config.metadata.type !== 'configuration') {
      throw new Error('Archivo de configuración inválido');
    }
    
    // Aplicar modo de simulación
    if (config.simulationMode) {
      state.simulationMode = config.simulationMode;
      // Actualizar el selector en la UI
      this.ui.elements.simulationTypeSelect.value = config.simulationMode;
      // Actualizar UI según el modo
      this.toggleSimulationMode();
    }
    
    // Aplicar configuración del canvas
    if (config.canvas) {
      if (config.canvas.width) {
        state.canvas.width = config.canvas.width;
        this.ui.elements.widthInput.value = config.canvas.width;
      }
      if (config.canvas.height) {
        state.canvas.height = config.canvas.height;
        this.ui.elements.heightInput.value = config.canvas.height;
      }
      if (config.canvas.background) {
        state.canvas.background = config.canvas.background;
        this.ui.elements.backgroundInput.value = config.canvas.background;
      }
    }
    
    // Aplicar cargas
    if (config.charges && Array.isArray(config.charges)) {
      state.charges = config.charges.map(chargeData => 
        new Charge(chargeData.id, chargeData.q, chargeData.x, chargeData.y, chargeData.color)
      );
      this.updateNextChargeId();
    }
    
    // Aplicar distribuciones continuas
    if (config.distributions && Array.isArray(config.distributions)) {
      state.distributions = config.distributions.map(distData => {
        // Crear la distribución según su tipo
        let distribution;
        
        switch (distData.type) {
          case 'line-infinite':
            distribution = new InfiniteLine(
              distData.id, 
              distData.chargeDensity, 
              distData.position, 
              distData.parameters.orientation
            );
            break;
          case 'line-finite':
            distribution = new FiniteLine(
              distData.id, 
              distData.chargeDensity, 
              distData.position, 
              distData.parameters.length,
              distData.parameters.orientation
            );
            break;
          case 'ring':
            distribution = new ChargedRing(
              distData.id, 
              distData.chargeDensity, 
              distData.position, 
              distData.parameters.radius
            );
            break;
          case 'disk':
            distribution = new ChargedDisk(
              distData.id, 
              distData.chargeDensity, 
              distData.position, 
              distData.parameters.radius
            );
            break;
          case 'sphere':
            distribution = new ChargedSphere(
              distData.id, 
              distData.chargeDensity, 
              distData.position, 
              distData.parameters.radius
            );
            break;
          case 'cylinder':
            distribution = new InfiniteCylinder(
              distData.id, 
              distData.chargeDensity, 
              distData.position, 
              distData.parameters.radius
            );
            break;
          case 'parallel-plates':
            distribution = new ParallelPlates(
              distData.id, 
              distData.chargeDensity, 
              distData.position, 
              distData.parameters.width,
              distData.parameters.separation
            );
            break;
          default:
            console.warn(`Tipo de distribución desconocido: ${distData.type}`);
            return null;
        }
        
        // Aplicar propiedades adicionales si están disponibles
        if (distData.color) distribution.color = distData.color;
        if (distData.visible !== undefined) distribution.visible = distData.visible;
        
        return distribution;
      }).filter(d => d !== null); // Filtrar distribuciones que no se pudieron crear
      
      this.updateNextDistributionId();
    }
    
    // Aplicar configuración de visualización
    if (config.visualization) {
      state.visualization = { ...state.visualization, ...config.visualization };
      
      // Actualizar checkboxes en la UI
      this.ui.elements.vectorsCheckbox.checked = state.visualization.showVectors;
      this.ui.elements.labelsCheckbox.checked = state.visualization.showLabels;
      this.ui.elements.pairForcesCheckbox.checked = state.visualization.showPairForces;
      this.ui.elements.netForcesCheckbox.checked = state.visualization.showNetForces;
      this.ui.elements.probeCheckbox.checked = state.visualization.showProbe;
      this.ui.elements.fieldLinesCheckbox.checked = state.visualization.showFieldLines;
      
      // Actualizar checkboxes del modo mixto si existen
      if (this.ui.elements.contributionsCheckbox) {
        this.ui.elements.contributionsCheckbox.checked = state.visualization.showContributions;
      }
      if (this.ui.elements.resultantCheckbox) {
        this.ui.elements.resultantCheckbox.checked = state.visualization.showResultant;
      }
    }
    
    // Aplicar configuración física
    if (config.physics) {
      state.physics = { ...state.physics, ...config.physics };
      this.ui.elements.scaleInput.value = state.physics.scale;
    }
    
    // Actualizar la interfaz
    this.setCanvasSize();
    this.ui.updateChargesList();
    this.ui.updateDistributionsList();
    this.updateProbeDisplay();
    this.draw();
    
    // Mostrar mensaje de confirmación
    const chargeCount = config.charges ? config.charges.length : 0;
    const distCount = config.distributions ? config.distributions.length : 0;
    this.showMessage(`Configuración cargada: ${chargeCount} cargas, ${distCount} distribuciones`, 'success');
  }
  
  // Actualizar el siguiente ID de carga basado en las cargas existentes
  updateNextChargeId() {
    if (state.charges.length > 0) {
      this.nextChargeId = Math.max(...state.charges.map(c => c.id)) + 1;
    } else {
      this.nextChargeId = 1;
    }
  }
  
  // Actualizar el siguiente ID de distribución basado en las distribuciones existentes
  updateNextDistributionId() {
    if (state.distributions.length > 0) {
      this.nextDistributionId = Math.max(...state.distributions.map(d => d.id)) + 1;
    } else {
      this.nextDistributionId = 1;
    }
  }
  
  // Mostrar mensaje temporal al usuario
  showMessage(text, type = 'info') {
    // Remover mensaje anterior si existe
    const existingMessage = document.querySelector('.temp-message');
    if (existingMessage) {
      existingMessage.remove();
    }
    
    // Crear nuevo mensaje
    const message = document.createElement('div');
    message.className = `temp-message temp-message-${type}`;
    message.textContent = text;
    message.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 20px;
      border-radius: 6px;
      font-weight: 500;
      z-index: 1000;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      transition: all 0.3s ease;
    `;
    
    // Aplicar estilos según el tipo
    if (type === 'success') {
      message.style.backgroundColor = '#10b981';
      message.style.color = 'white';
    } else if (type === 'error') {
      message.style.backgroundColor = '#ef4444';
      message.style.color = 'white';
    } else {
      message.style.backgroundColor = '#3b82f6';
      message.style.color = 'white';
    }
    
    document.body.appendChild(message);
    
    // Remover después de 3 segundos
    setTimeout(() => {
      message.style.opacity = '0';
      message.style.transform = 'translateX(100%)';
      setTimeout(() => message.remove(), 300);
    }, 3000);
  }
  
  // Métodos para ejercicios interactivos
  startExercise(exerciseId) {
    if (!this.exerciseManager.startExercise(exerciseId)) {
      this.showMessage('Ejercicio no encontrado', 'error');
      return;
    }
    
    const exercise = this.exerciseManager.exercises[exerciseId];
    this.ui.elements.exerciseTitle.textContent = exercise.title;
    this.ui.elements.exerciseDescription.textContent = exercise.description;
    
    // Mostrar contenido del ejercicio y ocultar selector
    this.ui.elements.exerciseContent.style.display = 'block';
    
    // Configurar la primera pregunta
    this.setupCurrentQuestion();
    this.updateExerciseProgress();
    
    this.showMessage('Ejercicio iniciado: ' + exercise.title, 'success');
  }
  
  setupCurrentQuestion() {
    const question = this.exerciseManager.getCurrentQuestion();
    if (!question) return;
    
    // Configurar la simulación para esta pregunta
    this.exerciseManager.setupQuestion();
    
    // Mostrar la pregunta
    this.ui.elements.exerciseQuestion.textContent = question.question;
    
    // Ocultar todos los tipos de respuesta
    this.ui.elements.multipleChoice.style.display = 'none';
    this.ui.elements.numericAnswer.style.display = 'none';
    this.ui.elements.clickAnswer.style.display = 'none';
    this.ui.elements.exerciseFeedback.style.display = 'none';
    this.ui.elements.hintContent.style.display = 'none';
    this.ui.elements.nextQuestion.style.display = 'none';
    this.ui.elements.submitAnswer.style.display = 'inline-block';
    
    // Configurar el tipo de respuesta específico
    if (question.type === 'multiple-choice') {
      this.setupMultipleChoice(question);
    } else if (question.type === 'numeric') {
      this.setupNumericAnswer(question);
    } else if (question.type === 'click') {
      this.setupClickAnswer(question);
    }
    
    // Redibujar la simulación
    this.draw();
  }
  
  setupMultipleChoice(question) {
    this.ui.elements.multipleChoice.style.display = 'block';
    this.ui.elements.optionA.textContent = question.options.a;
    this.ui.elements.optionB.textContent = question.options.b;
    this.ui.elements.optionC.textContent = question.options.c;
    this.ui.elements.optionD.textContent = question.options.d;
    
    // Limpiar selecciones previas
    const radioButtons = this.ui.elements.multipleChoice.querySelectorAll('input[type="radio"]');
    radioButtons.forEach(radio => {
      radio.checked = false;
      radio.parentElement.classList.remove('correct', 'incorrect');
    });
  }
  
  setupNumericAnswer(question) {
    this.ui.elements.numericAnswer.style.display = 'block';
    this.ui.elements.numericInput.value = '';
    this.ui.elements.unitLabel.textContent = question.unit || '';
  }
  
  setupClickAnswer(question) {
    this.ui.elements.clickAnswer.style.display = 'block';
    this.ui.elements.clickFeedback.textContent = '';
    state.exercise.targetPoint = question.targetPoint;
  }
  
  handleExerciseClick(x, y) {
    const question = this.exerciseManager.getCurrentQuestion();
    if (!question || question.type !== 'click') return;
    
    const result = this.exerciseManager.checkAnswer({ x, y });
    this.showExerciseFeedback(result);
  }
  
  submitAnswer() {
    const question = this.exerciseManager.getCurrentQuestion();
    if (!question) return;
    
    let userAnswer = null;
    
    if (question.type === 'multiple-choice') {
      const selectedRadio = this.ui.elements.multipleChoice.querySelector('input[type="radio"]:checked');
      if (!selectedRadio) {
        this.showMessage('Por favor selecciona una opción', 'error');
        return;
      }
      userAnswer = selectedRadio.value;
    } else if (question.type === 'numeric') {
      const numericValue = this.ui.elements.numericInput.value.trim();
      if (!numericValue) {
        this.showMessage('Por favor ingresa un valor numérico', 'error');
        return;
      }
      userAnswer = numericValue;
    } else if (question.type === 'click') {
      this.showMessage('Haz clic en el canvas para responder', 'info');
      return;
    }
    
    const result = this.exerciseManager.checkAnswer(userAnswer);
    this.showExerciseFeedback(result);
  }
  
  showExerciseFeedback(result) {
    this.ui.elements.exerciseFeedback.style.display = 'block';
    this.ui.elements.feedbackContent.innerHTML = result.explanation;
    this.ui.elements.submitAnswer.style.display = 'none';
    
    if (result.correct) {
      this.ui.elements.exerciseFeedback.className = 'exercise-feedback correct';
      
      // Marcar respuesta correcta en multiple choice
      const question = this.exerciseManager.getCurrentQuestion();
      if (question.type === 'multiple-choice') {
        const correctRadio = this.ui.elements.multipleChoice.querySelector(`input[value="${question.correct}"]`);
        if (correctRadio) {
          correctRadio.parentElement.classList.add('correct');
        }
      }
    } else {
      this.ui.elements.exerciseFeedback.className = 'exercise-feedback incorrect';
      
      // Marcar respuestas en multiple choice
      const question = this.exerciseManager.getCurrentQuestion();
      if (question.type === 'multiple-choice') {
        const selectedRadio = this.ui.elements.multipleChoice.querySelector('input[type="radio"]:checked');
        const correctRadio = this.ui.elements.multipleChoice.querySelector(`input[value="${question.correct}"]`);
        
        if (selectedRadio) {
          selectedRadio.parentElement.classList.add('incorrect');
        }
        if (correctRadio) {
          correctRadio.parentElement.classList.add('correct');
        }
      }
    }
    
    // Mostrar botón para siguiente pregunta
    if (state.exercise.currentQuestionIndex < state.exercise.questions.length - 1) {
      this.ui.elements.nextQuestion.style.display = 'inline-block';
    } else {
      // Es la última pregunta, mostrar resultados
      setTimeout(() => this.showExerciseResults(), 2000);
    }
  }
  
  showHint() {
    const hint = this.exerciseManager.getHint();
    if (hint) {
      this.ui.elements.hintContent.style.display = 'block';
      this.ui.elements.hintText.textContent = hint;
    }
  }
  
  nextExerciseQuestion() {
    if (this.exerciseManager.nextQuestion()) {
      this.setupCurrentQuestion();
      this.updateExerciseProgress();
    }
  }
  
  updateExerciseProgress() {
    const current = state.exercise.currentQuestionIndex + 1;
    const total = state.exercise.questions.length;
    const percentage = (current / total) * 100;
    
    this.ui.elements.exerciseProgress.textContent = `Pregunta ${current} de ${total}`;
    this.ui.elements.progressFill.style.width = `${percentage}%`;
  }
  
  showExerciseResults() {
    const results = this.exerciseManager.getResults();
    
    this.ui.elements.exerciseContent.style.display = 'none';
    this.ui.elements.exerciseResults.style.display = 'block';
    
    this.ui.elements.finalScore.textContent = `${results.score}/${results.totalQuestions}`;
    this.ui.elements.scorePercentage.textContent = `${results.percentage}%`;
    
    // Cambiar color según el resultado
    if (results.passed) {
      this.ui.elements.scorePercentage.style.color = 'var(--ok)';
      this.showMessage('¡Ejercicio completado exitosamente!', 'success');
    } else {
      this.ui.elements.scorePercentage.style.color = 'var(--warning)';
      this.showMessage('Ejercicio completado. ¡Sigue practicando!', 'info');
    }
  }
  
  endExercise() {
    this.exerciseManager.endExercise();
    
    // Ocultar contenido del ejercicio
    this.ui.elements.exerciseContent.style.display = 'none';
    this.ui.elements.exerciseResults.style.display = 'none';
    
    // Limpiar selector
    this.ui.elements.exerciseSelect.value = '';
    
    // Volver a la configuración por defecto
    state.charges = [
      new Charge(1, +1, 220, 220, '#22d3ee'),
      new Charge(2, -2, 520, 300, '#fb7185'),
    ];
    state.distributions = [];
    state.visualization.showVectors = true;
    state.visualization.showLabels = true;
    state.visualization.showFieldLines = true;
    state.physics.scale = PHYSICS.DEFAULT_SCALE;
    
    this.ui.updateChargesList();
    this.ui.updateDistributionsList();
    this.draw();
  }
}

// Clase para manejo del renderizado
class Renderer {
  constructor(context) {
    this.ctx = context;
    this.lastPlacedLabels = []; // Track labels from the last drawing cycle
  }
  
  getLastPlacedLabels() {
    return [...this.lastPlacedLabels]; // Return a copy
  }
  
  clear() {
    // Obtener color de fondo según el tema
    const isLightMode = document.body.classList.contains('light-mode');
    const bgColor = isLightMode ? '#f8fafc' : '#0a0f1e';
    
    this.ctx.fillStyle = bgColor;
    this.ctx.fillRect(0, 0, state.canvas.width, state.canvas.height);
  }
  
  drawBackground() {
    this.ctx.save();
    // Color del grid según el tema
    const isLightMode = document.body.classList.contains('light-mode');
    this.ctx.strokeStyle = isLightMode ? '#e2e8f0' : '#172036';
    this.ctx.globalAlpha = 0.4;
    
    const step = RENDER_CONFIG.GRID_SIZE;
    
    // Líneas verticales
    for (let x = step; x < state.canvas.width; x += step) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, state.canvas.height);
      this.ctx.stroke();
    }
    
    // Líneas horizontales
    for (let y = step; y < state.canvas.height; y += step) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(state.canvas.width, y);
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }
  
  drawFieldLines(charges, scale, distributions = []) {
    if (charges.length === 0 && distributions.length === 0) return;
    
    this.ctx.save();
    this.ctx.strokeStyle = '#e11d48';
    this.ctx.lineWidth = 2;
    this.ctx.globalAlpha = 0.8;
    
    const step = RENDER_CONFIG.FIELD_LINE_STEP;
    const maxLength = RENDER_CONFIG.FIELD_LINE_MAX_LENGTH;
    const density = RENDER_CONFIG.FIELD_LINE_DENSITY;
    
    // Dibujar líneas de campo para distribuciones continuas
    for (const distribution of distributions) {
      if (distribution.type === 'parallel-plates') {
        this.drawParallelPlatesFieldLines(distribution, scale);
      }
    }
    
    // Dibujar líneas de campo para cada carga
    for (const charge of charges) {
      const numLines = Math.max(4, Math.abs(charge.q) * density);
      
      for (let i = 0; i < numLines; i++) {
        const angle = (2 * Math.PI * i) / numLines;
        const startX = charge.x + (charge.radius + 5) * Math.cos(angle);
        const startY = charge.y + (charge.radius + 5) * Math.sin(angle);
        
        if (charge.q > 0) {
          // Para cargas positivas: líneas salen de la carga
          this.drawFieldLine(startX, startY, charges, scale, step, maxLength, distributions, 1);
        } else {
          // Para cargas negativas: líneas entran a la carga (dirección inversa)
          this.drawFieldLine(startX, startY, charges, scale, step, maxLength, distributions, -1);
        }
      }
    }
    
    this.ctx.restore();
  }
  
  drawFieldLine(startX, startY, charges, scale, step, maxLength, distributions = [], direction = 1) {
    const points = [];
    let x = startX;
    let y = startY;
    let totalLength = 0;
    
    // Seguir la línea de campo
    while (totalLength < maxLength && 
           x >= 0 && x <= state.canvas.width && 
           y >= 0 && y <= state.canvas.height) {
      
      // Calcular el campo eléctrico en el punto actual
      const field = PhysicsEngine.electricFieldAt(x, y, charges, scale, distributions);
      
      points.push({x, y, magnitude: field.magnitude});
      
      if (field.magnitude < 1e-10) break; // Campo muy débil, detener
      
      // Normalizar el vector de campo
      const magnitude = field.magnitude;
      const Ex_norm = field.Ex / magnitude;
      const Ey_norm = field.Ey / magnitude;
      
      // Verificar si estamos cerca de una carga (evitar singularidades)
      let tooClose = false;
      for (const charge of charges) {
        const dist = Math.hypot(x - charge.x, y - charge.y);
        if (dist < charge.radius + 3) {
          tooClose = true;
          break;
        }
      }
      
      if (tooClose) break;
      
      // Mover al siguiente punto siguiendo el campo
      // direction = 1 para cargas positivas (salen), -1 para negativas (entran)
      x += Ex_norm * step * direction;
      y += Ey_norm * step * direction;
      totalLength += step;
    }
    
    // Dibujar la línea conectando todos los puntos con colores según magnitud
    if (points.length > 1) {
      // Dibujar segmentos de línea con colores graduales
      for (let i = 0; i < points.length - 1; i++) {
        const point = points[i];
        const nextPoint = points[i + 1];
        const avgMagnitude = (point.magnitude + nextPoint.magnitude) / 2;
        const color = this.getFieldColorByMagnitude(avgMagnitude);
        
        this.ctx.strokeStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(point.x, point.y);
        this.ctx.lineTo(nextPoint.x, nextPoint.y);
        this.ctx.stroke();
      }
      
      // Dibujar flechas a lo largo de la línea (no solo al final)
      const arrowInterval = 40; // Distancia entre flechas
      const arrowSize = 5;
      
      for (let i = Math.floor(arrowInterval / step); i < points.length - 1; i += Math.floor(arrowInterval / step)) {
        const point = points[i];
        const nextPoint = points[i + 1];
        const dx = nextPoint.x - point.x;
        const dy = nextPoint.y - point.y;
        const angle = Math.atan2(dy, dx);
        
        // Usar el color basado en la magnitud en este punto
        const color = this.getFieldColorByMagnitude(point.magnitude);
        this.ctx.strokeStyle = color;
        
        this.ctx.beginPath();
        this.ctx.moveTo(point.x, point.y);
        this.ctx.lineTo(
          point.x - arrowSize * Math.cos(angle - 0.4),
          point.y - arrowSize * Math.sin(angle - 0.4)
        );
        this.ctx.moveTo(point.x, point.y);
        this.ctx.lineTo(
          point.x - arrowSize * Math.cos(angle + 0.4),
          point.y - arrowSize * Math.sin(angle + 0.4)
        );
        this.ctx.stroke();
      }
    }
  }
  
  drawParallelPlatesFieldLines(distribution, scale) {
    this.ctx.save();
    this.ctx.lineWidth = 2;
    this.ctx.globalAlpha = 0.7;
    
    const widthPx = distribution.parameters.width / scale;
    const separationPx = distribution.parameters.separation / scale;
    
    // Posiciones de las placas
    const leftPlateX = distribution.position.x - separationPx / 2;
    const rightPlateX = distribution.position.x + separationPx / 2;
    const plateTopY = distribution.position.y - widthPx / 2;
    const plateBottomY = distribution.position.y + widthPx / 2;
    
    // Líneas de campo horizontales entre las placas
    const numFieldLines = Math.max(5, Math.floor(widthPx / 25));
    const lineSpacing = widthPx / (numFieldLines + 1);
    
    // Calcular la magnitud del campo entre las placas
    const centerX = distribution.position.x;
    const centerY = distribution.position.y;
    const fieldAtCenter = PhysicsEngine.electricFieldAt(centerX, centerY, [], scale, [distribution]);
    const fieldMagnitude = fieldAtCenter.magnitude;
    const fieldColor = this.getFieldColorByMagnitude(fieldMagnitude);
    
    this.ctx.strokeStyle = fieldColor;
    
    for (let i = 1; i <= numFieldLines; i++) {
      const y = plateTopY + i * lineSpacing;
      const fieldLineStartX = leftPlateX + 8;
      const fieldLineEndX = rightPlateX - 8;
      
      // Dirección del campo basada en la carga
      const direction = distribution.chargeDensity > 0 ? 1 : -1;
      const startX = direction > 0 ? fieldLineStartX : fieldLineEndX;
      const endX = direction > 0 ? fieldLineEndX : fieldLineStartX;
      
      // Dibujar línea de campo
      this.ctx.beginPath();
      this.ctx.moveTo(startX, y);
      this.ctx.lineTo(endX, y);
      this.ctx.stroke();
      
      // Dibujar flechas a lo largo de la línea
      const arrowSpacing = 30;
      const numArrows = Math.max(1, Math.floor((fieldLineEndX - fieldLineStartX) / arrowSpacing));
      
      for (let j = 1; j <= numArrows; j++) {
        const arrowX = fieldLineStartX + (j * (fieldLineEndX - fieldLineStartX)) / (numArrows + 1);
        const arrowSize = 6;
        
        this.ctx.beginPath();
        this.ctx.moveTo(arrowX, y);
        this.ctx.lineTo(arrowX - direction * arrowSize, y - arrowSize/2);
        this.ctx.lineTo(arrowX - direction * arrowSize, y + arrowSize/2);
        this.ctx.closePath();
        this.ctx.fillStyle = fieldColor;
        this.ctx.fill();
      }
    }
    
    this.ctx.restore();
  }
  
  drawElectricField(charges, scale, distributions = []) {
    this.ctx.save();
    
    const gridSize = RENDER_CONFIG.GRID_SIZE;
    const maxLength = RENDER_CONFIG.VECTOR_MAX_LENGTH;
    const headSize = RENDER_CONFIG.VECTOR_HEAD_SIZE;
    const fieldScale = 2600 / PHYSICS.COULOMB_CONSTANT;
    
    for (let y = gridSize / 2; y < state.canvas.height; y += gridSize) {
      for (let x = gridSize / 2; x < state.canvas.width; x += gridSize) {
        
        // En modo mixto, mostrar contribuciones separadas si está habilitado
        if (state.simulationMode === 'mixed' && state.visualization.showContributions) {
          this.drawSeparateContributions(x, y, charges, distributions, scale, fieldScale, maxLength, headSize);
        } else {
          // Modo normal: campo total
          this.drawTotalField(x, y, charges, distributions, scale, fieldScale, maxLength, headSize);
        }
      }
    }
    
    this.ctx.restore();
  }
  
  // Función auxiliar para obtener color según la magnitud del campo
  getFieldColorByMagnitude(magnitude) {
    // Normalizar la magnitud a un rango de 0 a 1
    // Usamos escala logarítmica para mejor visualización
    const logMag = Math.log10(magnitude + 1);
    const maxLog = 12; // log10(1e12) para campos muy intensos
    const normalized = Math.min(1, logMag / maxLog);
    
    // Gradiente de colores: azul -> cyan -> verde -> amarillo -> naranja -> rojo
    if (normalized < 0.2) {
      // Azul a Cyan (campos débiles)
      const t = normalized / 0.2;
      return this.interpolateColor('#3b82f6', '#06b6d4', t);
    } else if (normalized < 0.4) {
      // Cyan a Verde
      const t = (normalized - 0.2) / 0.2;
      return this.interpolateColor('#06b6d4', '#10b981', t);
    } else if (normalized < 0.6) {
      // Verde a Amarillo
      const t = (normalized - 0.4) / 0.2;
      return this.interpolateColor('#10b981', '#fbbf24', t);
    } else if (normalized < 0.8) {
      // Amarillo a Naranja
      const t = (normalized - 0.6) / 0.2;
      return this.interpolateColor('#fbbf24', '#f97316', t);
    } else {
      // Naranja a Rojo (campos intensos)
      const t = (normalized - 0.8) / 0.2;
      return this.interpolateColor('#f97316', '#ef4444', t);
    }
  }
  
  // Función auxiliar para interpolar entre dos colores
  interpolateColor(color1, color2, t) {
    const r1 = parseInt(color1.slice(1, 3), 16);
    const g1 = parseInt(color1.slice(3, 5), 16);
    const b1 = parseInt(color1.slice(5, 7), 16);
    
    const r2 = parseInt(color2.slice(1, 3), 16);
    const g2 = parseInt(color2.slice(3, 5), 16);
    const b2 = parseInt(color2.slice(5, 7), 16);
    
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  
  drawTotalField(x, y, charges, distributions, scale, fieldScale, maxLength, headSize) {
    const field = PhysicsEngine.electricFieldAt(x, y, charges, scale, distributions);
    
    const vx = field.Ex * fieldScale;
    const vy = field.Ey * fieldScale;
    const length = Math.min(maxLength, Math.hypot(vx, vy));
    
    if (length < 1) return;
    
    const angle = Math.atan2(vy, vx);
    const intensity = length / maxLength;
    
    const x2 = x + length * Math.cos(angle);
    const y2 = y + length * Math.sin(angle);
    
    // Obtener color según la magnitud del campo
    const color = this.getFieldColorByMagnitude(field.magnitude);
    
    this.ctx.strokeStyle = color;
    this.ctx.fillStyle = color;
    this.ctx.globalAlpha = 0.3 + 0.6 * intensity;
    this.ctx.lineWidth = 1.2 + 1.8 * intensity;
    
    this.drawVector(x, y, x2, y2, headSize + 3 * intensity);
  }
  
  // Dibujar leyenda de colores para la magnitud del campo
  drawFieldColorLegend() {
    this.ctx.save();
    
    const legendWidth = 200;
    const legendHeight = 20;
    const legendX = state.canvas.width - legendWidth - 20;
    const legendY = 20;
    const segments = 100;
    
    // Detectar modo claro/oscuro
    const isLightMode = document.body.classList.contains('light-mode');
    
    // Dibujar fondo de la leyenda
    this.ctx.fillStyle = isLightMode ? 'rgba(255, 255, 255, 0.95)' : 'rgba(10, 15, 30, 0.85)';
    this.ctx.fillRect(legendX - 10, legendY - 25, legendWidth + 20, legendHeight + 60);
    
    // Borde del fondo
    if (isLightMode) {
      this.ctx.strokeStyle = '#cbd5e1';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(legendX - 10, legendY - 25, legendWidth + 20, legendHeight + 60);
    }
    
    // Título
    this.ctx.fillStyle = isLightMode ? '#1e293b' : '#e5e7eb';
    this.ctx.font = 'bold 12px system-ui, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Magnitud del Campo Eléctrico', legendX + legendWidth / 2, legendY - 10);
    
    // Dibujar gradiente de colores
    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      const magnitude = Math.pow(10, t * 12); // De 10^0 a 10^12
      const color = this.getFieldColorByMagnitude(magnitude);
      
      this.ctx.fillStyle = color;
      this.ctx.fillRect(legendX + (i * legendWidth / segments), legendY, legendWidth / segments + 1, legendHeight);
    }
    
    // Dibujar borde del gradiente
    this.ctx.strokeStyle = isLightMode ? '#64748b' : '#4b5563';
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeRect(legendX, legendY, legendWidth, legendHeight);
    
    // Etiquetas de magnitud
    this.ctx.fillStyle = isLightMode ? '#1e293b' : '#e5e7eb';
    this.ctx.font = '10px monospace';
    this.ctx.textAlign = 'center';
    
    const labels = [
      { pos: 0, text: '10⁰' },
      { pos: 0.25, text: '10³' },
      { pos: 0.5, text: '10⁶' },
      { pos: 0.75, text: '10⁹' },
      { pos: 1, text: '10¹²' }
    ];
    
    labels.forEach(label => {
      const x = legendX + label.pos * legendWidth;
      this.ctx.fillText(label.text, x, legendY + legendHeight + 12);
      // Línea de marcador
      this.ctx.strokeStyle = isLightMode ? '#64748b' : '#6b7280';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(x, legendY + legendHeight);
      this.ctx.lineTo(x, legendY + legendHeight + 5);
      this.ctx.stroke();
    });
    
    // Texto de unidades
    this.ctx.font = '9px system-ui, sans-serif';
    this.ctx.fillStyle = isLightMode ? '#64748b' : '#9ca3af';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('N/C', legendX + legendWidth / 2, legendY + legendHeight + 25);
    
    this.ctx.restore();
  }
  
  drawSeparateContributions(x, y, charges, distributions, scale, fieldScale, maxLength, headSize) {
    // Contribución de cargas puntuales
    if (charges.length > 0) {
      const fieldCharges = PhysicsEngine.electricFieldAt(x, y, charges, scale, []);
      const vx1 = fieldCharges.Ex * fieldScale;
      const vy1 = fieldCharges.Ey * fieldScale;
      const length1 = Math.min(maxLength * 0.8, Math.hypot(vx1, vy1));
      
      if (length1 >= 1) {
        const angle1 = Math.atan2(vy1, vx1);
        const intensity1 = length1 / (maxLength * 0.8);
        const x2_1 = x + length1 * Math.cos(angle1);
        const y2_1 = y + length1 * Math.sin(angle1);
        
        // Cargas puntuales con color según magnitud
        const color1 = this.getFieldColorByMagnitude(fieldCharges.magnitude);
        this.ctx.strokeStyle = color1;
        this.ctx.fillStyle = color1;
        this.ctx.globalAlpha = 0.4 + 0.5 * intensity1;
        this.ctx.lineWidth = 1 + 1.5 * intensity1;
        
        this.drawVector(x - 2, y - 2, x2_1 - 2, y2_1 - 2, headSize * 0.8);
      }
    }
    
    // Contribución de distribuciones continuas
    if (distributions.length > 0) {
      const fieldDistributions = PhysicsEngine.electricFieldAt(x, y, [], scale, distributions);
      const vx2 = fieldDistributions.Ex * fieldScale;
      const vy2 = fieldDistributions.Ey * fieldScale;
      const length2 = Math.min(maxLength * 0.8, Math.hypot(vx2, vy2));
      
      if (length2 >= 1) {
        const angle2 = Math.atan2(vy2, vx2);
        const intensity2 = length2 / (maxLength * 0.8);
        const x2_2 = x + length2 * Math.cos(angle2);
        const y2_2 = y + length2 * Math.sin(angle2);
        
        // Distribuciones con color según magnitud
        const color2 = this.getFieldColorByMagnitude(fieldDistributions.magnitude);
        this.ctx.strokeStyle = color2;
        this.ctx.fillStyle = color2;
        this.ctx.globalAlpha = 0.4 + 0.5 * intensity2;
        this.ctx.lineWidth = 1 + 1.5 * intensity2;
        
        this.drawVector(x + 2, y + 2, x2_2 + 2, y2_2 + 2, headSize * 0.8);
      }
    }
    
    // Campo resultante (si está habilitado)
    if (state.visualization.showResultant) {
      const fieldTotal = PhysicsEngine.electricFieldAt(x, y, charges, scale, distributions);
      const vx_total = fieldTotal.Ex * fieldScale;
      const vy_total = fieldTotal.Ey * fieldScale;
      const length_total = Math.min(maxLength, Math.hypot(vx_total, vy_total));
      
      if (length_total >= 1) {
        const angle_total = Math.atan2(vy_total, vx_total);
        const intensity_total = length_total / maxLength;
        const x2_total = x + length_total * Math.cos(angle_total);
        const y2_total = y + length_total * Math.sin(angle_total);
        
        // Campo resultante con color según magnitud
        const colorTotal = this.getFieldColorByMagnitude(fieldTotal.magnitude);
        this.ctx.strokeStyle = colorTotal;
        this.ctx.fillStyle = colorTotal;
        this.ctx.globalAlpha = 0.6 + 0.4 * intensity_total;
        this.ctx.lineWidth = 2 + 2 * intensity_total;
        
        this.drawVector(x, y, x2_total, y2_total, headSize + 2 * intensity_total);
      }
    }
  }
  
  drawVector(x1, y1, x2, y2, arrowSize) {
    // Dibujar línea del vector
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
    
    // Dibujar punta de flecha
    const angle = Math.atan2(y2 - y1, x2 - x1);
    this.ctx.beginPath();
    this.ctx.moveTo(x2, y2);
    this.ctx.lineTo(x2 + arrowSize * Math.cos(angle + 2.6), y2 + arrowSize * Math.sin(angle + 2.6));
    this.ctx.lineTo(x2 + arrowSize * Math.cos(angle - 2.6), y2 + arrowSize * Math.sin(angle - 2.6));
    this.ctx.closePath();
    this.ctx.fill();
  }
  
  drawCharges(charges, showLabels) {
    for (const charge of charges) {
      this.ctx.save();
      
      // Draw charge glow
      this.ctx.beginPath();
      this.ctx.arc(charge.x, charge.y, 18, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(255,255,255,0.06)';
      this.ctx.fill();
      
      // Draw charge body
      this.ctx.beginPath();
      this.ctx.arc(charge.x, charge.y, charge.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = charge.color;
      this.ctx.fill();
      
      // Draw charge sign
      this.ctx.fillStyle = '#0b1224';
      this.ctx.font = 'bold 12px system-ui,sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(charge.q >= 0 ? '+' : '−', charge.x, charge.y + 1);
      
      // Draw label if enabled
      if (showLabels) {
        this.drawChargeLabel(charge);
      }
      
      this.ctx.restore();
    }
  }
  
  drawChargeLabel(charge) {
    this.ctx.save();
    this.ctx.font = '12px system-ui,sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'bottom';
    
    const label = `Q${charge.id} = ${charge.q} C`;
    const padding = 6;
    const labelY = charge.y - 24;
    
    // Calculate label dimensions
    const textWidth = this.ctx.measureText(label).width;
    const labelWidth = textWidth + padding * 2;
    const labelHeight = 20;
    
    // Draw label background
    this.ctx.fillStyle = 'rgba(12,20,40,.95)';
    this.ctx.strokeStyle = '#243045';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.roundRect(charge.x - labelWidth / 2, labelY - labelHeight, labelWidth, labelHeight, 8);
    this.ctx.stroke();
    this.ctx.fill();
    
    // Draw label text
    this.ctx.fillStyle = '#e5e7eb';
    this.ctx.fillText(label, charge.x, labelY - 3);
    
    this.ctx.restore();
  }
  
  drawDistributions(distributions, scale) {
    console.log('Drawing distributions:', distributions.length, distributions);
    for (const distribution of distributions) {
      if (!distribution.visible) continue;
      
      console.log('Drawing distribution:', distribution.type, distribution);
      this.ctx.save();
      
      switch (distribution.type) {
        case 'line-infinite':
          this.drawInfiniteLine(distribution, scale);
          break;
        case 'line-finite':
          this.drawFiniteLine(distribution, scale);
          break;
        case 'ring':
          this.drawRing(distribution, scale);
          break;
        case 'disk':
          this.drawDisk(distribution, scale);
          break;
        case 'sphere':
          this.drawSphere(distribution, scale);
          break;
        case 'cylinder':
          this.drawCylinder(distribution, scale);
          break;
        case 'parallel-plates':
          this.drawParallelPlates(distribution, scale);
          break;
      }
      
      this.ctx.restore();
    }
  }
  
  drawInfiniteLine(distribution, scale) {
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 3;
    this.ctx.globalAlpha = 0.8;
    this.ctx.setLineDash([10, 5]);
    
    if (distribution.parameters.orientation === 'vertical') {
      this.ctx.beginPath();
      this.ctx.moveTo(distribution.position.x, 0);
      this.ctx.lineTo(distribution.position.x, state.canvas.height);
      this.ctx.stroke();
    } else {
      this.ctx.beginPath();
      this.ctx.moveTo(0, distribution.position.y);
      this.ctx.lineTo(state.canvas.width, distribution.position.y);
      this.ctx.stroke();
    }
    
    this.ctx.setLineDash([]);
    this.drawDistributionLabel(distribution, 'Línea ∞');
  }
  
  drawFiniteLine(distribution, scale) {
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 4;
    this.ctx.globalAlpha = 0.9;
    
    const lengthPx = distribution.parameters.length / scale;
    const halfLength = lengthPx / 2;
    
    this.ctx.beginPath();
    if (distribution.parameters.orientation === 'horizontal') {
      this.ctx.moveTo(distribution.position.x - halfLength, distribution.position.y);
      this.ctx.lineTo(distribution.position.x + halfLength, distribution.position.y);
    } else {
      this.ctx.moveTo(distribution.position.x, distribution.position.y - halfLength);
      this.ctx.lineTo(distribution.position.x, distribution.position.y + halfLength);
    }
    this.ctx.stroke();
    
    this.drawDistributionLabel(distribution, 'Línea');
  }
  
  drawRing(distribution, scale) {
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 3;
    this.ctx.globalAlpha = 0.8;
    
    const radiusPx = distribution.parameters.radius / scale;
    
    this.ctx.beginPath();
    this.ctx.arc(distribution.position.x, distribution.position.y, radiusPx, 0, Math.PI * 2);
    this.ctx.stroke();
    
    this.drawDistributionLabel(distribution, 'Anillo');
  }
  
  drawDisk(distribution, scale) {
    this.ctx.fillStyle = distribution.color;
    this.ctx.globalAlpha = 0.3;
    
    const radiusPx = distribution.parameters.radius / scale;
    
    this.ctx.beginPath();
    this.ctx.arc(distribution.position.x, distribution.position.y, radiusPx, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.globalAlpha = 0.8;
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    
    this.drawDistributionLabel(distribution, 'Disco');
  }
  
  drawSphere(distribution, scale) {
    this.ctx.fillStyle = distribution.color;
    this.ctx.globalAlpha = 0.2;
    
    const radiusPx = distribution.parameters.radius / scale;
    
    // Dibujar esfera como círculo con gradiente radial
    const gradient = this.ctx.createRadialGradient(
      distribution.position.x, distribution.position.y, 0,
      distribution.position.x, distribution.position.y, radiusPx
    );
    gradient.addColorStop(0, distribution.color + '80');
    gradient.addColorStop(1, distribution.color + '20');
    
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(distribution.position.x, distribution.position.y, radiusPx, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.globalAlpha = 0.8;
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([5, 3]);
    this.ctx.stroke();
    this.ctx.setLineDash([]);
    
    this.drawDistributionLabel(distribution, 'Esfera');
  }
  
  drawCylinder(distribution, scale) {
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 4;
    this.ctx.globalAlpha = 0.8;
    this.ctx.setLineDash([8, 4]);
    
    const radiusPx = distribution.parameters.radius / scale;
    
    // Dibujar como dos líneas paralelas verticales
    this.ctx.beginPath();
    this.ctx.moveTo(distribution.position.x - radiusPx, 0);
    this.ctx.lineTo(distribution.position.x - radiusPx, state.canvas.height);
    this.ctx.moveTo(distribution.position.x + radiusPx, 0);
    this.ctx.lineTo(distribution.position.x + radiusPx, state.canvas.height);
    this.ctx.stroke();
    
    this.ctx.setLineDash([]);
    this.drawDistributionLabel(distribution, 'Cilindro ∞');
  }
  
  drawParallelPlates(distribution, scale) {
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 6;
    this.ctx.globalAlpha = 0.9;
    this.ctx.setLineDash([]);
    
    const widthPx = distribution.parameters.width / scale;
    const separationPx = distribution.parameters.separation / scale;
    
    // Posiciones de las placas
    const leftPlateX = distribution.position.x - separationPx / 2;
    const rightPlateX = distribution.position.x + separationPx / 2;
    const plateTopY = distribution.position.y - widthPx / 2;
    const plateBottomY = distribution.position.y + widthPx / 2;
    
    // Dibujar placa izquierda
    this.ctx.beginPath();
    this.ctx.moveTo(leftPlateX, plateTopY);
    this.ctx.lineTo(leftPlateX, plateBottomY);
    this.ctx.stroke();
    
    // Dibujar placa derecha
    this.ctx.beginPath();
    this.ctx.moveTo(rightPlateX, plateTopY);
    this.ctx.lineTo(rightPlateX, plateBottomY);
    this.ctx.stroke();
    
    // Dibujar símbolos de carga en las placas
    this.ctx.font = '16px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillStyle = distribution.color;
    
    const chargeSymbol = distribution.chargeDensity > 0 ? '+' : '−';
    const oppositeSymbol = distribution.chargeDensity > 0 ? '−' : '+';
    
    // Símbolos en la placa izquierda
    for (let i = 0; i < 3; i++) {
      const y = plateTopY + (i + 1) * widthPx / 4;
      this.ctx.fillText(chargeSymbol, leftPlateX - 15, y);
    }
    
    // Símbolos en la placa derecha  
    for (let i = 0; i < 3; i++) {
      const y = plateTopY + (i + 1) * widthPx / 4;
      this.ctx.fillText(oppositeSymbol, rightPlateX + 15, y);
    }
    
    // Dibujar efectos de borde (líneas curvadas en las esquinas)
    this.drawPlateEdgeEffects(distribution, scale, leftPlateX, rightPlateX, plateTopY, plateBottomY);
    
    this.drawDistributionLabel(distribution, 'Placas ||');
  }
  
  drawPlateEdgeEffects(distribution, scale, leftPlateX, rightPlateX, plateTopY, plateBottomY) {
    // Usar un color diferente para distinguir los efectos de borde
    const edgeColor = distribution.chargeDensity > 0 ? '#3b82f6' : '#ef4444'; // Azul para positivo, rojo para negativo
    this.ctx.strokeStyle = edgeColor;
    this.ctx.lineWidth = 1.5;
    this.ctx.globalAlpha = 0.5;
    
    const direction = distribution.chargeDensity > 0 ? 1 : -1;
    const plateHeight = plateBottomY - plateTopY;
    
    // Líneas de campo curvadas en la parte superior e inferior
    for (let side = -1; side <= 1; side += 2) { // -1 para arriba, 1 para abajo
      const edgeY = side < 0 ? plateTopY : plateBottomY;
      const numEdgeLines = 3;
      
      for (let i = 0; i < numEdgeLines; i++) {
        const offsetX = (i + 1) * 15;
        
        // Línea desde la placa izquierda
        this.ctx.beginPath();
        this.ctx.moveTo(leftPlateX, edgeY);
        
        const controlY1 = edgeY + side * 20;
        const endX1 = leftPlateX - offsetX;
        const endY1 = edgeY + side * (30 + i * 15);
        
        this.ctx.quadraticCurveTo(leftPlateX - offsetX/2, controlY1, endX1, endY1);
        this.ctx.stroke();
        
        // Línea hacia la placa derecha
        this.ctx.beginPath();
        this.ctx.moveTo(endX1 + (rightPlateX - leftPlateX) + 2*offsetX, endY1);
        
        const controlY2 = edgeY + side * 20;
        
        this.ctx.quadraticCurveTo(rightPlateX + offsetX/2, controlY2, rightPlateX, edgeY);
        this.ctx.stroke();
        
        // Flecha en el extremo (lado izquierdo)
        const arrowSize = 4;
        this.ctx.beginPath();
        this.ctx.moveTo(endX1, endY1);
        this.ctx.lineTo(endX1 + arrowSize, endY1 - side * arrowSize/2);
        this.ctx.lineTo(endX1 + arrowSize, endY1 + side * arrowSize/2);
        this.ctx.closePath();
        this.ctx.fillStyle = edgeColor;
        this.ctx.fill();
      }
    }
  }
  
  drawDistributionLabel(distribution, typeLabel) {
    this.ctx.save();
    this.ctx.font = '12px system-ui,sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'bottom';
    this.ctx.globalAlpha = 1;
    
    const label = `${typeLabel} ${distribution.id}`;
    const subLabel = `ρ = ${distribution.chargeDensity.toExponential(1)}`;
    const padding = 6;
    const labelY = distribution.position.y - 30;
    
    // Calculate label dimensions
    const textWidth = Math.max(
      this.ctx.measureText(label).width,
      this.ctx.measureText(subLabel).width
    );
    const labelWidth = textWidth + padding * 2;
    const labelHeight = 32;
    
    // Draw label background
    this.ctx.fillStyle = 'rgba(12,20,40,.95)';
    this.ctx.strokeStyle = distribution.color;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.roundRect(distribution.position.x - labelWidth / 2, labelY - labelHeight, labelWidth, labelHeight, 6);
    this.ctx.stroke();
    this.ctx.fill();
    
    // Draw label text
    this.ctx.fillStyle = '#e5e7eb';
    this.ctx.fillText(label, distribution.position.x, labelY - 8);
    this.ctx.fillStyle = distribution.color;
    this.ctx.font = '10px monospace';
    this.ctx.fillText(subLabel, distribution.position.x, labelY + 4);
    
    this.ctx.restore();
  }
  
  drawPairForces(charges, scale) {
    if (charges.length < 2) return;
    
    const pairs = this.calculateForcePairs(charges, scale);
    this.lastPlacedLabels = []; // Reset for this drawing cycle
    this.renderForceArrows(pairs);
    this.updateMetricsPanel(pairs, charges, scale);
  }
  
  calculateForcePairs(charges, scale) {
    const pairs = [];
    
    for (let i = 0; i < charges.length; i++) {
      for (let j = i + 1; j < charges.length; j++) {
        const chargeA = charges[i];
        const chargeB = charges[j];
        
        const forceAB = PhysicsEngine.forceOnChargeByCharge(chargeA, chargeB, scale);
        const forceBA = PhysicsEngine.forceOnChargeByCharge(chargeB, chargeA, scale);
        
        const dx_px = chargeB.x - chargeA.x;
        const dy_px = chargeB.y - chargeA.y;
        const distance = PhysicsEngine.toMeters(Math.hypot(dx_px, dy_px), scale);
        
        pairs.push({
          chargeA,
          chargeB,
          forceAB,
          forceBA,
          distance
        });
      }
    }
    
    return pairs;
  }
  
  renderForceArrows(pairs) {
    this.ctx.save();
    this.ctx.globalAlpha = 0.95;
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = '#facc15';
    this.ctx.fillStyle = '#facc15';
    
    // Use class property for placed labels
    for (const pair of pairs) {
      this.drawForceArrow(pair.chargeA, pair.forceAB, pair, 'A→B', this.lastPlacedLabels);
      this.drawForceArrow(pair.chargeB, pair.forceBA, pair, 'B→A', this.lastPlacedLabels);
    }
    
    this.ctx.restore();
  }
  
  drawForceArrow(charge, force, pair, label, placedLabels) {
    const scale = RENDER_CONFIG.FORCE_ARROW_SCALE;
    const maxLength = RENDER_CONFIG.FORCE_ARROW_MAX_LENGTH;
    const offset = RENDER_CONFIG.SIDE_OFFSET;
    
    const length = Math.min(maxLength, force.magnitude * scale);
    if (length < 1) return;
    
    // Calculate offset position to avoid overlap
    const dx = pair.chargeB.x - pair.chargeA.x;
    const dy = pair.chargeB.y - pair.chargeA.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist; // Normal vector
    const ny = dx / dist;
    
    const offsetSign = label.includes('A') ? 1 : -1;
    const startX = charge.x + offsetSign * offset * nx;
    const startY = charge.y + offsetSign * offset * ny;
    
    const endX = startX + length * Math.cos(force.angle);
    const endY = startY + length * Math.sin(force.angle);
    
    // Draw arrow
    this.ctx.beginPath();
    this.ctx.moveTo(startX, startY);
    this.ctx.lineTo(endX, endY);
    this.ctx.stroke();
    
    // Draw arrowhead
    const headSize = 6;
    this.ctx.beginPath();
    this.ctx.moveTo(endX, endY);
    this.ctx.lineTo(endX + headSize * Math.cos(force.angle + 2.6), endY + headSize * Math.sin(force.angle + 2.6));
    this.ctx.lineTo(endX + headSize * Math.cos(force.angle - 2.6), endY + headSize * Math.sin(force.angle - 2.6));
    this.ctx.closePath();
    this.ctx.fill();
    
    // Draw label (simplified for now)
    this.drawForceLabel(endX, endY, force, pair, label, placedLabels);
  }
  
  drawForceLabel(x, y, force, pair, label, placedLabels) {
    this.ctx.save();
    this.ctx.font = '11px system-ui,sans-serif';
    
    // Determinar qué carga recibe la fuerza y cuál la ejerce basándose en el label
    let fromCharge, toCharge;
    if (label.includes('A→B')) {
      fromCharge = pair.chargeB.id;
      toCharge = pair.chargeA.id;
    } else {
      fromCharge = pair.chargeA.id;
      toCharge = pair.chargeB.id;
    }
    
    const line1 = `F${toCharge}←${fromCharge} = ${force.magnitude.toExponential(2)} N`;
    const line2 = `r = ${pair.distance.toExponential(2)} m`;
    const line3 = `θ = ${(force.angle * 180 / Math.PI).toFixed(0)}°`;
    
    const maxWidth = Math.max(
      this.ctx.measureText(line1).width,
      this.ctx.measureText(line2).width,
      this.ctx.measureText(line3).width
    );
    
    const labelWidth = maxWidth + 14;
    const labelHeight = 48; // Three lines
    
    // Find best position for label avoiding overlaps
    const bestPosition = this.findBestLabelPosition(
      x, y, labelWidth, labelHeight, force.angle, placedLabels
    );
    
    const labelX = bestPosition.x;
    const labelY = bestPosition.y;
    
    // Store this label position to avoid future overlaps
    placedLabels.push({
      x: labelX,
      y: labelY,
      width: labelWidth,
      height: labelHeight
    });
    
    // Draw label background
    this.ctx.fillStyle = 'rgba(12,20,40,.92)';
    this.ctx.strokeStyle = '#243045';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.roundRect(labelX - labelWidth/2, labelY - labelHeight/2, labelWidth, labelHeight, 8);
    this.ctx.stroke();
    this.ctx.fill();
    
    // Draw text
    this.ctx.fillStyle = '#e5e7eb';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(line1, labelX, labelY - 12);
    this.ctx.fillText(line2, labelX, labelY);
    this.ctx.fillText(line3, labelX, labelY + 12);
    
    this.ctx.restore();
  }
  
  findBestLabelPosition(arrowEndX, arrowEndY, labelWidth, labelHeight, forceAngle, placedLabels) {
    // Define multiple candidate positions around the arrow end
    const baseDistance = 35; // Increased minimum distance from arrow end
    const candidates = [
      // Primary: perpendicular to force direction (both sides)
      {
        x: arrowEndX + baseDistance * Math.cos(forceAngle + Math.PI/2),
        y: arrowEndY + baseDistance * Math.sin(forceAngle + Math.PI/2),
        priority: 1
      },
      {
        x: arrowEndX + baseDistance * Math.cos(forceAngle - Math.PI/2),
        y: arrowEndY + baseDistance * Math.sin(forceAngle - Math.PI/2),
        priority: 1
      },
      // Secondary: along force direction (both sides, further away)
      {
        x: arrowEndX + (baseDistance + 25) * Math.cos(forceAngle),
        y: arrowEndY + (baseDistance + 25) * Math.sin(forceAngle),
        priority: 2
      },
      {
        x: arrowEndX - (baseDistance + 25) * Math.cos(forceAngle),
        y: arrowEndY - (baseDistance + 25) * Math.sin(forceAngle),
        priority: 3
      },
      // Tertiary: diagonal positions with more distance
      {
        x: arrowEndX + (baseDistance + 15) * Math.cos(forceAngle + Math.PI/4),
        y: arrowEndY + (baseDistance + 15) * Math.sin(forceAngle + Math.PI/4),
        priority: 4
      },
      {
        x: arrowEndX + (baseDistance + 15) * Math.cos(forceAngle - Math.PI/4),
        y: arrowEndY + (baseDistance + 15) * Math.sin(forceAngle - Math.PI/4),
        priority: 4
      },
      {
        x: arrowEndX + (baseDistance + 15) * Math.cos(forceAngle + 3*Math.PI/4),
        y: arrowEndY + (baseDistance + 15) * Math.sin(forceAngle + 3*Math.PI/4),
        priority: 5
      },
      {
        x: arrowEndX + baseDistance * Math.cos(forceAngle - 3*Math.PI/4),
        y: arrowEndY + baseDistance * Math.sin(forceAngle - 3*Math.PI/4),
        priority: 5
      }
    ];
    
    // Sort candidates by priority
    candidates.sort((a, b) => a.priority - b.priority);
    
    // Find the best candidate that doesn't overlap
    for (const candidate of candidates) {
      // Check if position is within canvas bounds
      const minX = labelWidth/2 + 10;
      const maxX = state.canvas.width - labelWidth/2 - 10;
      const minY = labelHeight/2 + 10;
      const maxY = state.canvas.height - labelHeight/2 - 10;
      
      if (candidate.x < minX || candidate.x > maxX || 
          candidate.y < minY || candidate.y > maxY) {
        continue;
      }
      
      // Check for overlaps with existing labels
      let hasOverlap = false;
      for (const placed of placedLabels) {
        if (this.labelsOverlap(candidate.x, candidate.y, labelWidth, labelHeight,
                              placed.x, placed.y, placed.width, placed.height)) {
          hasOverlap = true;
          break;
        }
      }
      
      // Also check for overlaps with charges
      if (!hasOverlap) {
        for (const charge of state.charges) {
          const chargeRadius = charge.radius + 15; // Add extra clearance around charges
          const distance = Math.hypot(candidate.x - charge.x, candidate.y - charge.y);
          if (distance < chargeRadius + Math.max(labelWidth, labelHeight) / 2) {
            hasOverlap = true;
            break;
          }
        }
      }
      
      if (!hasOverlap) {
        return { x: candidate.x, y: candidate.y };
      }
    }
    
    // If no good position found, use the first candidate with bounds correction
    const fallback = candidates[0];
    return {
      x: Math.max(labelWidth/2 + 10, Math.min(state.canvas.width - labelWidth/2 - 10, fallback.x)),
      y: Math.max(labelHeight/2 + 10, Math.min(state.canvas.height - labelHeight/2 - 10, fallback.y))
    };
  }
  
  labelsOverlap(x1, y1, w1, h1, x2, y2, w2, h2) {
    // Add more padding to avoid labels being too close
    const padding = 10;
    const left1 = x1 - w1/2 - padding;
    const right1 = x1 + w1/2 + padding;
    const top1 = y1 - h1/2 - padding;
    const bottom1 = y1 + h1/2 + padding;
    
    const left2 = x2 - w2/2;
    const right2 = x2 + w2/2;
    const top2 = y2 - h2/2;
    const bottom2 = y2 + h2/2;
    
    return !(left1 > right2 || right1 < left2 || top1 > bottom2 || bottom1 < top2);
  }
  
  updateMetricsPanel(pairs, charges, scale) {
    const panel = document.getElementById('metricsPanel');
    if (!panel) return;

    let html = `
      <div>
        <h4>Fuerzas entre pares</h4>
        <table>
          <thead>
            <tr>
              <th>Par</th>
              <th>|F| (N)</th>
              <th>r (m)</th>
              <th>θ (°)</th>
            </tr>
          </thead>
          <tbody>
    `;

    for (const pair of pairs) {
      const angleA = (pair.forceAB.angle * 180 / Math.PI).toFixed(0);
      const angleB = (pair.forceBA.angle * 180 / Math.PI).toFixed(0);

      html += `
        <tr class="mono">
          <td>F_{${pair.chargeA.id}←${pair.chargeB.id}}</td>
          <td>${pair.forceAB.magnitude.toExponential(2)}</td>
          <td>${pair.distance.toExponential(2)}</td>
          <td>${angleA}</td>
        </tr>
        <tr class="mono">
          <td>F_{${pair.chargeB.id}←${pair.chargeA.id}}</td>
          <td>${pair.forceBA.magnitude.toExponential(2)}</td>
          <td>${pair.distance.toExponential(2)}</td>
          <td>${angleB}</td>
        </tr>
      `;
    }

    html += `
          </tbody>
        </table>
      </div>
    `;

    // Add net forces section if enabled
    if (state.visualization.showNetForces && charges && charges.length > 1) {
      html += `
        <div style="margin-top: 15px;">
          <h4>Fuerzas Netas</h4>
          <table>
            <thead>
              <tr>
                <th>Carga</th>
                <th>|F_net| (N)</th>
                <th>θ (°)</th>
                <th>F_x (N)</th>
                <th>F_y (N)</th>
              </tr>
            </thead>
            <tbody>
      `;

      for (let i = 0; i < charges.length; i++) {
        const netForce = PhysicsEngine.netForceOnCharge(i, charges, scale);
        const angle = (netForce.angle * 180 / Math.PI).toFixed(0);

        html += `
          <tr class="mono">
            <td>Q_{${charges[i].id}}</td>
            <td>${netForce.magnitude.toExponential(2)}</td>
            <td>${angle}</td>
            <td>${netForce.Fx.toExponential(2)}</td>
            <td>${netForce.Fy.toExponential(2)}</td>
          </tr>
        `;
      }

      html += `
            </tbody>
          </table>
        </div>
      `;
    }

    panel.innerHTML = html;
  }  drawNetForces(charges, scale, existingLabels = []) {
    if (charges.length < 2) return;
    
    this.ctx.save();
    this.ctx.globalAlpha = 0.9;
    this.ctx.lineWidth = 3;
    this.ctx.strokeStyle = '#10b981'; // Green color for net forces (instead of red)
    this.ctx.fillStyle = '#10b981';
    
    // Start with existing labels and add new ones
    const placedLabels = [...existingLabels];
    
    // Calculate and draw net force for each charge
    for (let i = 0; i < charges.length; i++) {
      const netForce = PhysicsEngine.netForceOnCharge(i, charges, scale);
      
      // Only draw if force is significant
      if (netForce.magnitude > 1e-15) {
        this.drawNetForceArrow(charges[i], netForce, scale, placedLabels);
      }
    }
    
    this.ctx.restore();
    
    // Update metrics panel if pair forces are not shown
    if (!state.visualization.showPairForces) {
      this.updateMetricsPanel([], charges, scale);
    }
  }
  
  drawNetForceArrow(charge, netForce, scale, placedLabels) {
    const scale_factor = RENDER_CONFIG.FORCE_ARROW_SCALE;
    const maxLength = RENDER_CONFIG.FORCE_ARROW_MAX_LENGTH;
    
    // Calculate arrow length with scaling
    let length = Math.min(netForce.magnitude * scale_factor, maxLength);
    length = Math.max(length, 15); // Minimum visible length
    
    // Calculate arrow end position
    const endX = charge.x + length * Math.cos(netForce.angle);
    const endY = charge.y + length * Math.sin(netForce.angle);
    
    // Draw arrow shaft
    this.ctx.beginPath();
    this.ctx.moveTo(charge.x, charge.y);
    this.ctx.lineTo(endX, endY);
    this.ctx.stroke();
    
    // Draw arrowhead
    const headSize = RENDER_CONFIG.VECTOR_HEAD_SIZE * 1.5; // Larger head for net force
    this.ctx.beginPath();
    this.ctx.moveTo(endX, endY);
    this.ctx.lineTo(endX + headSize * Math.cos(netForce.angle + 2.6), endY + headSize * Math.sin(netForce.angle + 2.6));
    this.ctx.lineTo(endX + headSize * Math.cos(netForce.angle - 2.6), endY + headSize * Math.sin(netForce.angle - 2.6));
    this.ctx.closePath();
    this.ctx.fill();
    
    // Draw label for net force
    this.drawNetForceLabel(endX, endY, netForce, charge, placedLabels);
  }
  
  drawNetForceLabel(x, y, force, charge, placedLabels) {
    this.ctx.save();
    this.ctx.font = '11px monospace';
    
    // Create label text
    const magnitude = force.magnitude.toExponential(1);
    const angle = (force.angle * 180 / Math.PI).toFixed(0);
    const label = `F_net(${charge.id})`;
    const line1 = `${magnitude} N`;
    const line2 = `${angle}°`;
    
    // Calculate label dimensions
    const maxWidth = Math.max(
      this.ctx.measureText(label).width,
      this.ctx.measureText(line1).width,
      this.ctx.measureText(line2).width
    );
    const labelWidth = maxWidth + 14;
    const labelHeight = 36; // Three lines for net force
    
    // Find best position for label avoiding overlaps
    const bestPosition = this.findBestLabelPosition(
      x, y, labelWidth, labelHeight, force.angle, placedLabels
    );
    
    const labelX = bestPosition.x;
    const labelY = bestPosition.y;
    
    // Store this label position to avoid future overlaps
    placedLabels.push({
      x: labelX,
      y: labelY,
      width: labelWidth,
      height: labelHeight
    });
    
    // Draw label background
    this.ctx.fillStyle = 'rgba(15,23,42,0.92)';
    this.ctx.strokeStyle = '#10b981'; // Green border to match arrow
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.roundRect(labelX - labelWidth/2, labelY - labelHeight/2, labelWidth, labelHeight, 6);
    this.ctx.stroke();
    this.ctx.fill();
    
    // Draw label text
    this.ctx.fillStyle = '#10b981'; // Green text to match arrow
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(label, labelX, labelY - 8);
    this.ctx.fillText(line1, labelX, labelY + 4);
    this.ctx.fillText(line2, labelX, labelY + 16);
    
    this.ctx.restore();
  }
}

// Event listeners para controles de modo mixto
function initializeMixedModeListeners() {
  const showContributionsCheckbox = document.getElementById('showContributions');
  const showResultantCheckbox = document.getElementById('showResultant');
  
  if (showContributionsCheckbox) {
    showContributionsCheckbox.addEventListener('change', (e) => {
      state.visualization.showContributions = e.target.checked;
      draw();
    });
  }
  
  if (showResultantCheckbox) {
    showResultantCheckbox.addEventListener('change', (e) => {
      state.visualization.showResultant = e.target.checked;
      draw();
    });
  }
}

// ============================================
// FUNCIONALIDAD DEL MODAL DE CRÉDITOS
// ============================================
function initCreditsModal() {
  const aboutBtn = document.querySelector('.about-btn');
  const modal = document.getElementById('aboutModal');
  const closeBtn = document.querySelector('.modal-close');

  console.log('Inicializando modal de créditos...');
  console.log('Botón "Acerca de":', aboutBtn);
  console.log('Modal:', modal);
  console.log('Botón cerrar:', closeBtn);

  if (aboutBtn && modal) {
    // Abrir modal
    aboutBtn.addEventListener('click', () => {
      console.log('Click en botón Acerca de');
      modal.classList.add('active');
    });

    // Cerrar modal con botón X
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        console.log('Click en botón cerrar');
        modal.classList.remove('active');
      });
    }

    // Cerrar modal clickeando fuera del contenido
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        console.log('Click fuera del modal');
        modal.classList.remove('active');
      }
    });

    // Cerrar modal con tecla ESC
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        console.log('Tecla ESC presionada');
        modal.classList.remove('active');
      }
    });
    
    console.log('Modal inicializado correctamente');
  } else {
    console.error('No se pudo inicializar el modal. Elementos faltantes.');
  }
}

// ============================================
// FUNCIONALIDAD DEL TEMA CLARO/OSCURO
// ============================================
function initThemeToggle() {
  const themeToggle = document.getElementById('themeToggle');
  const body = document.body;
  
  // Cargar tema guardado
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    body.classList.add('light-mode');
  }
  
  // Toggle del tema
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      body.classList.toggle('light-mode');
      
      // Guardar preferencia
      if (body.classList.contains('light-mode')) {
        localStorage.setItem('theme', 'light');
      } else {
        localStorage.setItem('theme', 'dark');
      }
      
      // Redibujar el canvas con el nuevo tema
      draw();
    });
  }
}

// Instancia global del simulador
let simulator;

// Inicialización cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  simulator = new ElectricFieldSimulator();
  initializeMixedModeListeners();
  initCreditsModal(); // Inicializar modal aquí
  initThemeToggle(); // Inicializar toggle de tema
});