import { useState, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import './Login.css'

gsap.registerPlugin(useGSAP)

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const cardRef  = useRef(null)
  const titleRef = useRef(null)
  const errorRef = useRef(null)
  const btnRef   = useRef(null)
  const arrowRef = useRef(null)
  const ring1Ref = useRef(null)
  const ring2Ref = useRef(null)

  const { contextSafe } = useGSAP(() => {
    // Ambient rotation continua de los anillos (solo transform — performance)
    gsap.to(ring1Ref.current, { rotation: 360,  duration: 70, repeat: -1, ease: 'none' })
    gsap.to(ring2Ref.current, { rotation: -360, duration: 110, repeat: -1, ease: 'none' })

    const mm = gsap.matchMedia()
    mm.add(
      {
        isDesktop:    '(min-width: 640px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        const { reduceMotion } = ctx.conditions

        if (reduceMotion) {
          // Detener rotación ambiental
          gsap.killTweensOf([ring1Ref.current, ring2Ref.current])
          gsap.set(
            [cardRef.current, titleRef.current, '.lf', '.bg-shape'],
            { autoAlpha: 1, y: 0, x: 0, scale: 1, letterSpacing: 'inherit' }
          )
          return
        }

        // Timeline con defaults heredados — skill gsap-timeline
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out' },
        })

        tl.addLabel('bg',   0)
          .addLabel('card', 0.25)
          .addLabel('form', 0.65)

        // Fondo: anillos y glow aparecen primero
        tl.fromTo('.bg-shape',
          { autoAlpha: 0, scale: 0.85 },
          { autoAlpha: 1, scale: 1, duration: 1.1, stagger: 0.18 },
          'bg'
        )

        // Card: entra desde abajo con escala sutil (glass materializing)
        tl.fromTo(cardRef.current,
          { y: 44, autoAlpha: 0, scale: 0.97 },
          { y: 0,  autoAlpha: 1, scale: 1,    duration: 0.7 },
          'card'
        )

        // Título: letterSpacing colapsa — cinematic, no lo hace ningún template
        tl.fromTo(titleRef.current,
          { letterSpacing: '0.15em', autoAlpha: 0 },
          { letterSpacing: '-0.025em', autoAlpha: 1, duration: 0.8, ease: 'expo.out' },
          'card+=0.1'
        )

        // Campos y footer en stagger desde abajo
        tl.fromTo('.lf',
          { y: 18, autoAlpha: 0 },
          { y: 0,  autoAlpha: 1, duration: 0.45, stagger: 0.09 },
          'form'
        )
      }
    )
  }, { scope: cardRef })

  // contextSafe garantiza que los tweens se limpian junto al scope GSAP.
  // Los refs solo se leen dentro del callback (ejecución diferida, no durante render).
  // eslint-disable-next-line react-hooks/refs
  const handleBtnEnter = contextSafe(() => {
    gsap.to(arrowRef.current, { x: 7,  duration: 0.28, ease: 'power2.out' })
    gsap.to(btnRef.current,   { scale: 1.02, duration: 0.22, ease: 'power2.out' })
  })
  // eslint-disable-next-line react-hooks/refs
  const handleBtnLeave = contextSafe(() => {
    gsap.to(arrowRef.current, { x: 0,  duration: 0.4, ease: 'elastic.out(1,0.5)' })
    gsap.to(btnRef.current,   { scale: 1,    duration: 0.35, ease: 'elastic.out(1,0.4)' })
  })

  // eslint-disable-next-line react-hooks/refs
  const shakeCard = contextSafe(() => {
    gsap.to(cardRef.current, {
      keyframes: { x: [-9, 9, -6, 6, -3, 3, 0] },
      duration: 0.5, ease: 'none'
    })
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.includes('@')) { setError('Dirección de correo inválida'); shakeCard(); return }
    if (password.length < 6)  { setError('Mínimo 6 caracteres');          shakeCard(); return }

    setLoading(true)
    gsap.to(btnRef.current, { autoAlpha: 0.65, scale: 0.97, duration: 0.16 })

    try {
      await new Promise(r => setTimeout(r, 1400))
      gsap.to(cardRef.current, { y: -36, autoAlpha: 0, scale: 0.96, duration: 0.45, ease: 'power3.in' })
    } catch {
      setError('Error de conexión. Intenta de nuevo.')
      shakeCard()
    } finally {
      setLoading(false)
      gsap.to(btnRef.current, { autoAlpha: 1, scale: 1, duration: 0.18 })
    }
  }

  useGSAP(() => {
    if (error && errorRef.current) {
      gsap.fromTo(errorRef.current,
        { autoAlpha: 0, y: -10, height: 0 },
        { autoAlpha: 1, y: 0,   height: 'auto', duration: 0.32, ease: 'power2.out' }
      )
    }
  }, { dependencies: [error], scope: cardRef })

  return (
    <div className="lp">

      {/* ── Fondo geométrico: anillos precisos + glow ámbar ── */}
      {/* Geometría calculada, no blobs aleatorios — diferencia clave vs AI  */}
      <div className="bg-shape bg-ring bg-ring-1" ref={ring1Ref} aria-hidden="true" />
      <div className="bg-shape bg-ring bg-ring-2" ref={ring2Ref} aria-hidden="true" />
      <div className="bg-shape bg-glow"                          aria-hidden="true" />

      {/* ── Card de vidrio esmerilado ── */}
      <div className="lp-card" ref={cardRef}>

        {/* Marca */}
        <div className="lp-brand lf">
          <span className="brand-mark">WA</span>
          <span className="brand-sep" aria-hidden="true" />
          <span className="brand-name">WorkApp</span>
        </div>

        <h1 className="lp-title" ref={titleRef}>
          Bienvenido<br />de vuelta.
        </h1>

        {error && (
          <div className="lp-error" ref={errorRef} role="alert">
            <span className="error-dot" aria-hidden="true" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>

          <div className="lp-field lf">
            <label htmlFor="lp-email" className="lp-label">Correo electrónico</label>
            <div className="lp-input-wrap">
              <input
                id="lp-email"
                type="email"
                placeholder="tu@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                className="lp-input"
              />
            </div>
          </div>

          <div className="lp-field lf">
            <div className="lp-label-row">
              <label htmlFor="lp-pass" className="lp-label">Contraseña</label>
              <button type="button" className="lp-forgot">¿Olvidaste?</button>
            </div>
            <div className="lp-input-wrap">
              <input
                id="lp-pass"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                className="lp-input"
              />
            </div>
          </div>

          <button
            ref={btnRef}
            type="submit"
            className="lp-btn lf"
            disabled={loading}
            onMouseEnter={handleBtnEnter}
            onMouseLeave={handleBtnLeave}
          >
            {loading
              ? <span className="lp-spinner" aria-label="Cargando" />
              : <>
                  <span>Entrar</span>
                  <span className="lp-arrow" ref={arrowRef} aria-hidden="true">→</span>
                </>
            }
          </button>

        </form>

        <p className="lp-footer lf">
          ¿Sin cuenta?{' '}
          <button type="button" className="lp-link">Regístrate gratis</button>
        </p>

      </div>
    </div>
  )
}
