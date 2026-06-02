# Guía de Tipografía por Sección Web
> Basada en las 20 fuentes descargadas en /fonts/
> Principio: cada sección tiene un trabajo distinto → cada sección necesita una fuente distinta

---

## Por qué importa elegir la fuente correcta por sección

| Sección | Su trabajo | Lo que necesita la fuente |
|---------|-----------|--------------------------|
| Header / Navbar | Orientar, identificar la marca | Compacta, clara, ≤ 14px legible |
| Hero | Impactar, retener en 2 segundos | Personalidad fuerte, escalable |
| Contenido | Que el usuario lea sin fatiga | Máxima legibilidad a 16-18px |
| Sidebar | Información secundaria densa | Compacta, neutral |
| Footer | Legal, links, datos de contacto | Pequeña, legible, discreta |

---

## Header / Navbar

**Criterio**: Se lee entre 13-16px en desktop, 14px en mobile. Necesita claridad extrema
en peso medium/semibold sin perder personalidad de marca.

| Fuente | Peso ideal | Por qué |
|--------|-----------|---------|
| **Manrope** ★ | 500–600 | Geométrica pura, proporciones exactas, el spacing es perfecto en nav |
| **Inter** | 500 | El estándar de UI — funciona siempre, nunca decepciona |
| **Work Sans** | 500–600 | Más carácter que Inter, igual de legible |
| **DM Sans** | 500 | Moderna, startup-feel, bien en marcas tech |
| **Raleway** | 600 | Para marcas que quieren elegancia en el nav |

```css
/* Navbar recomendado */
nav { font-family: 'Manrope', sans-serif; font-weight: 500; font-size: 0.9rem; }
.nav-brand { font-weight: 700; letter-spacing: -0.02em; }
.nav-link   { font-weight: 500; letter-spacing: 0.01em; }
```

---

## Hero / Banner Principal

**Criterio**: Se ve entre 36px y 96px. Puede ser dramática, inusual, con personalidad.
Es el primer impacto visual — aquí se rompen las reglas.

### Para marcas editoriales / premium / culturales
| Fuente | Peso | Efecto |
|--------|------|--------|
| **Playfair Display** ★ | 400–700 | Contraste dramático entre trazos — impacto inmediato |
| **Lora** | 700 | Más suave que Playfair, elegante, cálida |
| **Libre Baskerville** | 700 | Clásica, académica, autoridad |
| **Neuton** | 300 | Ultra-ligera, poética, minimal |

### Para marcas geométricas / tech / modernas
| Fuente | Peso | Efecto |
|--------|------|--------|
| **Josefin Sans** ★ | 700 | Geométrica perfecta, espaciado editorial |
| **Raleway** | 200–300 | Ultra-light enorme → impacto por contraste |
| **Montserrat** | 800–900 | Bloque denso, fuerza visual |
| **Manrope** | 800 | Más sofisticada que Montserrat |

### Para marcas amigables / consumer
| Fuente | Peso | Efecto |
|--------|------|--------|
| **Poppins** ★ | 600–700 | Geométrica redondeada — accesible y moderna |
| **Nunito** | 700–800 | Muy redondeada, cálida, invitadora |
| **Rubik** | 700 | Como Poppins pero más compacta |

```css
/* Hero editorial */
.hero-title {
  font-family: 'Playfair Display', serif;
  font-weight: 700;
  font-size: clamp(3rem, 8vw, 7rem);
  line-height: 1.05;
  letter-spacing: -0.03em;
}

/* Hero geométrico */
.hero-title {
  font-family: 'Josefin Sans', sans-serif;
  font-weight: 700;
  font-size: clamp(3rem, 8vw, 7rem);
  line-height: 1.0;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

/* Hero minimalista (impacto por peso ligero + tamaño enorme) */
.hero-title {
  font-family: 'Raleway', sans-serif;
  font-weight: 200;
  font-size: clamp(4rem, 10vw, 9rem);
  line-height: 1.0;
  letter-spacing: -0.02em;
}
```

---

## Sección de Contenido (Body / Artículos / Texto largo)

**Criterio**: Se lee a 16-18px durante minutos. La fatiga ocular es el enemigo.
La fuente debe tener excelente ritmo vertical y spacing entre letras natural.

| Fuente | Estilo | Ideal para |
|--------|--------|-----------|
| **Lora** ★ | Serif | Blogs, artículos, contenido largo — cálida y legible |
| **Source Sans 3** ★ | Sans | Documentación, texto técnico, neutro y limpio |
| **Open Sans** | Sans | Contenido general — probado en millones de sitios |
| **Libre Baskerville** | Serif | Contenido académico, periódicos, autoridad |
| **Nunito** | Sans | Contenido amigable, apps, educación |
| **Lato** | Sans | Corporativo, presentaciones, balanceado |
| **Roboto** | Sans | Apps, material design, denso pero legible |

```css
/* Para artículos / blogs */
.content-body {
  font-family: 'Lora', serif;
  font-weight: 400;
  font-size: 1.125rem;        /* 18px — no menos para lectura cómoda */
  line-height: 1.75;          /* La línea más importante — jamás < 1.5 */
  letter-spacing: 0.01em;
  max-width: 68ch;            /* ~65-70 chars — el ancho ideal para leer */
}

/* Para contenido técnico / docs */
.content-body {
  font-family: 'Source Sans 3', sans-serif;
  font-size: 1rem;
  line-height: 1.7;
  max-width: 72ch;
}

/* Para apps / interfaces con texto */
.content-body {
  font-family: 'Open Sans', sans-serif;
  font-size: 1rem;
  line-height: 1.65;
}
```

---

## Sidebar

**Criterio**: Espacio reducido, información secundaria: categorías, tags, widgets, filtros.
Necesita funcionar bien entre 12-14px y soportar líneas cortas bien.

| Fuente | Peso | Por qué |
|--------|------|---------|
| **Inter** ★ | 400–500 | Nació para UI a tamaños pequeños — ideal |
| **DM Sans** | 400 | Moderna, compacta, fácil de leer pequeña |
| **Roboto** | 400 | Muy compacta, perfecta para sidebars densas |
| **Work Sans** | 400 | Legible pequeña, tiene personalidad propia |

```css
/* Sidebar */
.sidebar {
  font-family: 'Inter', sans-serif;
  font-size: 0.875rem;
  line-height: 1.5;
}
.sidebar-title {
  font-family: 'Inter', sans-serif;
  font-weight: 600;
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.6;
}
.sidebar-item {
  font-weight: 400;
  font-size: 0.875rem;
}
```

---

## Footer

**Criterio**: Links de copyright, políticas, redes sociales. Se ve a 12-14px.
Debe desaparecer visualmente sin desaparecer funcionalmente.

| Fuente | Por qué |
|--------|---------|
| **Inter** ★ | Perfecto a 12px — diseñado para eso |
| **Lato** | Elegante en tamaños pequeños, weight 300 impecable |
| **Open Sans** | Legible a cualquier tamaño |
| **Manrope** | Más personalidad que Inter, sigue siendo clara |

```css
/* Footer */
footer {
  font-family: 'Lato', sans-serif;
  font-weight: 300;
  font-size: 0.8125rem;
  line-height: 1.6;
  opacity: 0.7;
}
footer strong, .footer-brand {
  font-weight: 700;
  opacity: 1;
}
```

---

## Combinaciones completas (parejas que funcionan juntas)

### 1. Editorial Premium
**Para**: Revistas, portfolios, agencias creativas, lujo
```
Hero:      Playfair Display 700
Títulos:   Playfair Display 400
Cuerpo:    Lora 400
UI/Nav:    Manrope 500
Sidebar:   Inter 400
```

### 2. Tech / SaaS Moderno
**Para**: Startups, apps, dashboards, productos digitales
```
Hero:      Josefin Sans 700 (uppercase)
Títulos:   Manrope 700
Cuerpo:    Source Sans 3 400
UI/Nav:    Inter 500
Sidebar:   Inter 400
```

### 3. Minimalista de Alto Impacto
**Para**: Portfolios de diseño, estudios de arquitectura, marcas premium
```
Hero:      Raleway 200 (enorme)
Títulos:   Raleway 600
Cuerpo:    Open Sans 300
UI/Nav:    Work Sans 500
Sidebar:   Work Sans 400
```

### 4. Amigable / Consumer
**Para**: Apps de bienestar, educación, productos para todos
```
Hero:      Poppins 700
Títulos:   Poppins 600
Cuerpo:    Nunito 400
UI/Nav:    DM Sans 500
Sidebar:   DM Sans 400
```

### 5. Corporativo / Profesional
**Para**: Consultoras, servicios financieros, B2B
```
Hero:      Montserrat 800
Títulos:   Montserrat 600
Cuerpo:    Lato 400
UI/Nav:    Roboto 500
Sidebar:   Roboto 400
```

### 6. Clásico / Académico
**Para**: Blogs de escritura, publicaciones, museos, contenido cultural
```
Hero:      Libre Baskerville 700
Títulos:   Libre Baskerville 400
Cuerpo:    Lora 400
Sub-texto: Source Sans 3 300
UI/Nav:    Work Sans 400
```

---

## Reglas de oro que nunca fallan

1. **Máximo 2 familias en un mismo proyecto** (3 si una es monospace para código)
2. **Serif para contenido largo, sans para UI** — cada uno tiene su lugar
3. **Line-height mínimo 1.6 para body text** — por debajo fatiga la vista
4. **font-display: swap siempre** — ya está en nuestro fonts.css
5. **Las serifas necesitan más letter-spacing que las sans** en tamaños grandes
6. **Peso 300 + tamaño enorme** = elegancia. **Peso 800 + tamaño normal** = estructura
7. **Nunca uses la misma fuente en el mismo peso para dos jerarquías distintas**
