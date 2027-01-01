## 📋 JIRA Ticket
<!-- Obligatorio - sin ticket no se acepta el PR -->
ELMP-XXX: [Título del ticket]

## 🔖 Tipo de cambio
<!-- Marca con una X el tipo -->
- [ ] 🚀 `feat` — Nueva funcionalidad / nueva pantalla
- [ ] 🐛 `fix` — Corrección de bug visual o lógico
- [ ] 🔧 `refactor` — Mejora de código sin nueva funcionalidad
- [ ] 🎨 `style` — Cambios de UI/CSS sin lógica
- [ ] 📄 `docs` — Documentación únicamente
- [ ] 🔒 `security` — Corrección de seguridad
- [ ] 🚑 `hotfix` — Fix urgente de producción

## 📝 Resumen
<!-- Explica qué se implementó y por qué. Mínimo 2 oraciones. -->

## 🖥️ Pantallas / Componentes afectados
<!-- Lista las vistas o componentes nuevos o modificados -->
| Tipo | Nombre | Descripción |
|------|--------|-------------|
| Pantalla nueva | `LoginScreen` | |
| Componente modificado | `UserCard` | |

## 📁 Archivos creados
<!-- Lista los archivos nuevos -->
-

## ✏️ Archivos modificados
<!-- Lista los archivos existentes que cambiaron y qué se cambió -->
-

## 🔗 Integración con API
<!-- Endpoints que consume este PR -->
| Método | Ruta | Usado en |
|--------|------|----------|
| `GET`  | `/api/...` | `NombreComponente` |

- [ ] No consume ningún endpoint nuevo

## 🗄 Cambios en base de datos (Database Changes)
- [ ] ¿Este PR requiere cambios de schema o migración previa en BD? (Sí / No)
- [ ] Si sí: ¿El script de migración fue probado y verificado en QA?
- [ ] Si sí: ¿La migración corre en base de datos ANTES del deployment de código?

## 🧪 Cómo probar
<!-- Pasos específicos para reproducir el flujo completo -->
1.
2.
3.

**Resultado esperado:**

**Casos borde a validar:**
- [ ] ¿Qué pasa si la API falla?
- [ ] ¿Qué pasa con datos vacíos?
- [ ] ¿Funciona en mobile / responsive?

## 📸 Evidencia
<!-- OBLIGATORIO para cambios visuales -->

### Antes
<!-- Screenshot del estado anterior (si aplica) -->

### Después
<!-- Screenshot del resultado final -->

### Mobile (si aplica)
<!-- Screenshot en viewport móvil -->

## ✅ Checklist del Autor
<!-- Completa ANTES de abrir el PR -->
- [ ] El código sigue las convenciones de naming del proyecto
- [ ] No hay credenciales, API keys, o secrets en el código
- [ ] No hay `console.log` o código de debug
- [ ] Los componentes nuevos son reutilizables y están en la carpeta correcta
- [ ] El manejo de errores de API está implementado (estados de error/loading)
- [ ] Se validó en los navegadores objetivo (Chrome, Safari, Firefox)
- [ ] Se validó en mobile / responsive
- [ ] No hay warnings en consola
- [ ] El código fue probado localmente y funciona
- [ ] El PR tiene menos de 500 líneas *(si no, justificar abajo)*
- [ ] El branch está actualizado con `development`

**Justificación si el PR supera 500 líneas:**
>

## 👀 Checklist del Reviewer
<!-- Completa ANTES de aprobar -->
- [ ] La UI corresponde al diseño del ticket / Figma
- [ ] La lógica corresponde al ticket de JIRA
- [ ] No hay datos sensibles expuestos en el cliente
- [ ] El manejo de errores y estados de carga es correcto
- [ ] Se ve bien en mobile y desktop
- [ ] No hay re-renders innecesarios o problemas de performance
- [ ] El autor resolvió todos mis comentarios anteriores

**Aprobado ✅**

## 💬 Notas adicionales
<!-- Contexto extra, decisiones de diseño, deuda técnica conocida, etc. -->
